// The assembly: the core's own routes and background work (Sprocket, the
// feedback board, updates, what the team arranges in the factory's files),
// and every extension module served with its host. An extension's routes
// and its own answers are answered only while it is installed, its
// background work runs only then, and its plugs reach the others (and the
// core) only then. What persona tests and the other kobolds that look at
// an app run on is the product as the launcher starts it, and Playwright's
// browser, unless the tests give stand-ins.

import { join } from "node:path";

import { FACTORY_FOLDER } from "@software-factory/core";

import type { ActivityView } from "../api.ts";
import { cardsFor, connectedCards } from "../cards/cards-for.ts";
import { type CodeHost, codeHostFor } from "../code-host.ts";
import { guidesFor } from "../extension-guides.ts";
import { homeLayoutRoutes } from "../home-layout.ts";
import type { Route } from "../http.ts";
import type { App, Browser, BrowserWish } from "../kobble/browser.ts";
import { SupportTalk, supportRoutes } from "../kobble/support.ts";
import type { Press } from "../kobble/support-buttons.ts";
import { placesNow } from "../kobble/support-places.ts";
import type { SupportPlug } from "../kobble/support-plug.ts";
import { watchMemory } from "../memory/serve.ts";
import { MemorySync } from "../memory/sync.ts";
import { publicAnswer } from "../memory/visibility.ts";
import { Refused } from "../refused.ts";
import type { SupportTools } from "../kobble/support-tools.ts";
import { type ExtensionModule, slotFillers } from "../plugs/extension.ts";
import type { Session } from "../session.ts";
import { coreOf } from "./core-routes.ts";
import { hostOf } from "./host.ts";
import { servePlugged } from "./plug-board.ts";

// What a kobold that looks at an app runs on: the apps it can be sent
// into, an app's address as it is now (the first app's without a
// product), and a browser.
export type TestsRunOn = {
  apps: () => App[];
  app: (product: string | null) => Promise<string>;
  browser: (wish?: BrowserWish) => Promise<Browser>;
};

type Options = {
  // The extension modules Kobble ships with (stand-ins in the tests).
  modules: ExtensionModule[];
  testsRunOn?: TestsRunOn;
  // Starts the factory again on a new Kobble, with the parts that ran.
  restartFactory?: (resume: string[]) => Promise<void>;
};

// Tells the page what of Kobble changed ("signals", "explorations" …).
function tellerOf(tell: (event: string) => void) {
  return (what: string) => {
    tell(`event: kobble-changed\ndata: ${JSON.stringify({ what })}\n\n`);
  };
}

export function assemble(
  session: Session,
  tell: (event: string) => void,
  on: {
    // The page's whole state changed.
    stateChanged: () => void;
    // A job's line changed.
    activity: (activity: ActivityView) => void;
  },
  options: Options,
) {
  const { project } = session.options;
  const changed = tellerOf(tell);
  const isOn = (id: string) => session.isOn(id);
  const slots = slotFillers(options.modules);
  const { stateChanged, activity } = on;
  const host = hostOf(session, {
    changed,
    stateChanged,
    activity,
    slots,
    ...(options.testsRunOn ? { testsRunOn: options.testsRunOn } : {}),
  });
  const board = servePlugged(options.modules, host, isOn);
  session.plugged.plugInto(board.plug);
  const core = coreOf(session, changed, {
    slots,
    plug: board.plug,
    ...(options.restartFactory
      ? { restartFactory: options.restartFactory }
      : {}),
  });
  const { press, pressable } = pressOf(stateChanged);
  const memory = new MemorySync({
    project,
    isPublic: publicAnswer(() => codeHostOfProject(session, slots)),
  });
  let stopMemory = () => {};
  const support = supportOf(session, changed, board.support, press);
  return {
    routes: {
      ...core.routes,
      ...supportRoutes(support),
      ...homeRoutes(project, session, changed, board.home),
      ...board.routes(),
    },
    answers: board.answers,
    // For the API another program uses (app-api.ts).
    plug: board.plug,
    cards: () => connectedCards(join(project, FACTORY_FOLDER), slots.tasks),
    changed,
    supportTools: (): SupportTools => support.tools(),
    // The server's routes, all of them: what Sprocket may press.
    pressable,
    // Where the server answers the kobolds' tools and the webhooks.
    listen: (base: string) => {
      board.listen(base);
      support.serveToolsAt(`${base}/kobble/support/mcp`);
    },
    reconcile: board.reconcile,
    start: () => {
      board.reconcile();
      core.start();
      stopMemory = watchMemory(memory);
    },
    close: () => {
      stopMemory();
      board.close();
      core.close();
    },
  };
}

// The project's own code host; none before there is a board or one.
function codeHostOfProject(
  session: Session,
  slots: ReturnType<typeof slotFillers>,
): CodeHost | null {
  const factory = join(session.options.project, FACTORY_FOLDER);
  const board = cardsFor(factory, slots.tasks);
  if ("problem" in board) return null;
  const host = codeHostFor(
    factory,
    session.options.available.extensions,
    slots.code,
    board.repository,
  );
  return "problem" in host ? null : host;
}

// Every route of the server's, once it has them all (pressable): what
// Sprocket presses for the team, as the page's buttons do.
function pressOf(stateChanged: () => void) {
  let routes: Record<string, Route> = {};
  const press: Press = async (route, body = null, path) => {
    const handle = routes[route];
    if (!handle)
      throw new Refused(
        "That button is not there now: the extension it belongs to may be off.",
      );
    const at = new URL(path ?? route.split(" ")[1] ?? "/", "http://localhost");
    const answer = await handle(body, at);
    stateChanged();
    return answer;
  };
  const pressable = (all: Record<string, Route>) => {
    routes = all;
    return all;
  };
  return { press, pressable };
}

// Sprocket, the support kobold, with the installed extensions' plugs into it.
function supportOf(
  session: Session,
  changed: (what: string) => void,
  plugs: () => SupportPlug[],
  press: Press,
): SupportTalk {
  const { project } = session.options;
  return new SupportTalk({
    claude: session.options.coach.claude,
    project,
    onChange: () => {
      changed("support");
    },
    plugs,
    places: () => placesNow(project, session.options.available),
    guides: () => guidesFor(project, session.options.available, "support"),
    factory: join(project, FACTORY_FOLDER),
    press,
  });
}

// Home: how the team arranged it, and the data of the blocks the installed
// extensions bring.
function homeRoutes(
  project: string,
  session: Session,
  changed: (what: string) => void,
  blocks: () => Record<string, unknown>,
): Record<string, Route> {
  const factory = () => {
    const state = session.state();
    return state.mode === "factory" ? state : null;
  };
  return {
    ...homeLayoutRoutes(project, changed, () =>
      (factory()?.addOns ?? []).flatMap((one) => one.brings.blocks),
    ),
    "GET /api/home": () => ({ blocks: blocks() }),
  };
}
