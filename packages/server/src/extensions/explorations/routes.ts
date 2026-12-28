// The Explorations pages' routes: the list, one exploration, and its
// buttons (Start, New exploration, Drop, Make, Open, Test, Hand off, Keep
// exploring, what a
// person does on the board, and what they say to the kobold). Each change is told to the page;
// the kobold's tools are answered at /api/kobble/explorations/mcp/<id>.

import type { Board, Claude, KobbleStore } from "@software-factory/core";

import { asked, field } from "../../asked.ts";
import { memoryShown } from "../../memory/block.ts";
import type { Cards } from "../../cards/cards.ts";
import type { Route } from "../../http.ts";
import { productLook } from "./product-look.ts";
import type { PageReading } from "./web-pages.ts";
import { checkSetup } from "./prototype-upkeep.ts";
import { fileAnswer, pictureAnswer } from "./board-files.ts";
import { boardRoutes } from "./board-routes.ts";
import { runRoutes } from "./run-routes.ts";
import { situationRoutes, situationsShown } from "./situation-route.ts";
import {
  dropExploration,
  explorationOf,
  freshExploration,
  newExploration,
  startExploration,
  prototypeToHandOff,
} from "./actions.ts";
import { ExplorationPrototypes } from "./prototypes.ts";
import { PrototypeKeeper } from "./keeper.ts";
import { toldOfPrototypes } from "./told.ts";
import { unmadeIn } from "./unmade.ts";
import { openFindings } from "./expert-state.ts";
import { ExplorationTalks } from "./talks.ts";
import { talkRoutes } from "./talk-routes.ts";
import type { HandOffNow } from "./route-makers.ts";
import { makersFor } from "./route-makers.ts";
import { moveOldStates } from "./old-states.ts";
import { settling } from "./hand-off-seen.ts";
import { handOffRunner } from "./hand-off-now.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import type { PersonasPlug } from "../../plugs/personas.ts";
import type { SignalsPlug } from "../../plugs/signals.ts";
import { fileRefusals } from "./refusals.ts";
import { guideFiles } from "../../skill-folder.ts";
import { doodleFiles } from "./doodle-files.ts";
import type { PastBuild } from "../../plugs/work.ts";
import { explorationPage, explorationsView } from "./views.ts";
import { ExplorationWorlds } from "./worlds.ts";
import { HandOffs, withHandOff } from "./handing-off.ts";
import { testPrototype } from "./test-prototype.ts";
import { expertRoutes } from "./expert-routes.ts";
import { panelNotes } from "../../memory/state.ts";
import { versionRoutes } from "./version-routes.ts";
import type { StartBrowser } from "./doodle-browser.ts";

export type ExplorationsOptions = {
  project: string;
  root: string;
  claude: Claude;
  store: () => KobbleStore;
  // The same, none while the project has no factory yet: for timers.
  records: () => KobbleStore | null;
  cards: () => Cards;
  // The last cards the builder built (the Factory's plug), to estimate a
  // hand-off by.
  pastBuilds?: () => Promise<PastBuild[]>;
  // Shows cards just handed off on the Factory page at once (the Factory's
  // plug).
  placed?: (numbers: number[]) => Promise<void>;
  // Who an idea is for (Personas' plug) and the prototypes' tests
  // (Testing's); none while that extension is not installed.
  personas: () => PersonasPlug | null;
  testing: () => TestsPlug | null;
  // Where a refusal of Doodle's permissions is filed (Signals' plug).
  signals?: () => SignalsPlug | null;
  // Doodle's browser, to try the prototypes (doodle-browser.ts); none: it
  // only reads.
  browser?: StartBrowser;
  onChange: () => void;
  // How a link's page is read, asked about frames and photographed, and a
  // made prototype photographed (the web and Playwright, but in tests).
} & PageReading;

// A button: done, then the page is told.
const buttonOf =
  (onChange: () => void) =>
  (act: (body: unknown) => unknown): Route =>
  async (body) => {
    const answer = await act(body);
    onChange();
    return answer ?? {};
  };

export function servedExplorations(options: ExplorationsOptions) {
  const { store } = options;
  const worlds = new ExplorationWorlds(options);
  const talks = new ExplorationTalks({
    ...options,
    worlds,
    refused: fileRefusals(options.signals ?? (() => null), options.project),
  });
  const prototypes = new ExplorationPrototypes({ ...options, worlds });
  // Keeps the open explorations' prototypes ready (keeper.ts).
  const keeper = new PrototypeKeeper({
    ...options,
    mode: prototypes.mode,
    start: (id, key) => prototypes.open(id, key),
  });
  toldOfPrototypes(prototypes, talks);
  // A restart while a maker was at work: it carries on.
  prototypes.pickUpCutOff();
  // Handed off, by the button or the kobold (hand-off-now.ts).
  const handOffs = new HandOffs(options.onChange);
  const handOffNow: HandOffNow = handOffRunner(
    handOffs,
    { prototypes },
    options,
  );
  const parts = { talks, prototypes, keeper, worlds, handOffs, handOffNow };
  talks.makeWith(makersFor(options, handOffNow, parts));
  const button = buttonOf(options.onChange);
  const making = (id: string, key: string) =>
    prototypes.mode.runOf(id, key).making;
  const routes = {
    ...readRoutes(store, parts, options),
    ...expertRoutes(store, button, talks),
    ...buttonRoutes(store, button, {
      ...parts,
      personas: options.personas,
      unmade: (board) => unmadeIn(options.project, board),
    }),
    ...talkRoutes(store, talks, button),
    ...boardRoutes(store, button, talks, options),
    ...versionRoutes(store, button, { root: options.root, talks, prototypes }),
  };
  return {
    routes,
    // While a hand-off is under way the factory is at work.
    handingOff: () => handOffs.any(),
    talks,
    prototypes,
    keeper,
    worlds,
    // Test: a test on the prototype's branch, as the exploration's
    // first persona; it shows on the prototype's card.
    testRoute: button((body) => ({
      test: testPrototype(store(), options.testing(), body, making),
    })),
    // What an earlier version left waiting or kept for later is moved on
    // (old-states.ts), once the factory runs.
    oldStates: () => moveOldStates(oldStatesOn(options, handOffNow)),
    close: () => {
      for (const one of [talks, keeper, prototypes]) one.close();
    },
    checkSetup: () => {
      checkSetup(options);
    },
  };
}

// What the Doodle and Expert panels show: their files, as they are.
const agentRoutes = (
  project: string,
  factory: string,
): Record<string, Route> => ({
  "GET /api/kobble/explorations/agents": () => ({
    // The shared memory stands next to Doodle's files.
    doodle: [...doodleFiles(factory), ...memoryShown(project)],
    expert: guideFiles(factory, "expert"),
    // What the memory has to say for information only.
    memory: panelNotes(project),
  }),
});

function readRoutes(
  store: () => KobbleStore,
  on: {
    talks: ExplorationTalks;
    prototypes: ExplorationPrototypes;
    handOffs: HandOffs;
    worlds: ExplorationWorlds;
  },
  options: ExplorationsOptions,
): Record<string, Route> {
  const { talks, prototypes, handOffs } = on;
  // An unfinished hand-off whose cards reached To do another way is
  // handed off (hand-off-seen.ts), looked at as the page is opened.
  const settle = settling(options, handOffs, prototypes);
  return {
    "GET /api/kobble/explorations/picture": (_body, url) =>
      pictureAnswer(
        store(),
        asked(url, "id", "exploration"),
        asked(url, "name", "picture"),
      ),
    "GET /api/kobble/explorations/file": (_body, url) =>
      fileAnswer(
        store(),
        explorationOf(store(), asked(url, "id", "exploration")).id,
        asked(url, "name", "file"),
      ),
    ...agentRoutes(options.project, options.root),
    "GET /api/kobble/explorations": async () => {
      await settle(
        store()
          .all("explorations")
          .map((one) => one.id),
      );
      return explorationsView(
        store(),
        (one) => talks.view(one),
        (one) => prototypes.runs(one),
        options.personas(),
        (one) => handOffs.has(one),
      );
    },
    "GET /api/kobble/exploration": async (_body, url) => {
      const id = asked(url, "id", "exploration");
      explorationOf(store(), id);
      await settle([id]);
      return pageOf(id, on, options);
    },
  };
}

// One exploration, as its page reads it.
function pageOf(
  id: string,
  on: {
    talks: ExplorationTalks;
    prototypes: ExplorationPrototypes;
    handOffs: HandOffs;
    worlds: ExplorationWorlds;
  },
  options: ExplorationsOptions,
) {
  const { talks, prototypes } = on;
  const exploration = explorationOf(options.store(), id);
  const running = on.handOffs.has(id);
  return explorationPage(options.store(), withHandOff(exploration, running), {
    runs: prototypes.runs(id),
    canRun: prototypes.mode.canStart(),
    canStartOver: prototypes.mode.canStartOver(),
    situations: situationsShown(on.worlds, id),
    talk: talks.view(id),
    handingOff: running,
    unmade: unmadeIn(options.project, options.store().board(id)),
    personas: options.personas(),
    testing: options.testing(),
    expertLooking: talks.expert.looking(id),
    look: productLook(options.root),
  });
}

function buttonRoutes(
  store: () => KobbleStore,
  button: (act: (body: unknown) => unknown) => Route,
  on: {
    talks: ExplorationTalks;
    prototypes: ExplorationPrototypes;
    keeper: PrototypeKeeper;
    handOffNow: HandOffNow;
    handOffs: HandOffs;
    personas: () => PersonasPlug | null;
    // The prototypes never made, left out of a hand-off.
    unmade: (board: Board) => string[];
    worlds: ExplorationWorlds;
  },
): Record<string, Route> {
  const { talks, prototypes } = on;
  const id = (body: unknown) => explorationOf(store(), field(body, "id")).id;
  const key = (body: unknown) => field(body, "key");
  return {
    "POST /api/kobble/explorations": button((body) => ({
      exploration: newExploration(store(), body, on.personas()),
    })),
    "POST /api/kobble/explorations/fresh": button(() => ({
      exploration: freshExploration(store()),
    })),
    "POST /api/kobble/explorations/start": button((body) => {
      const started = id(body);
      if (startExploration(store(), started)) void talks.begin(started);
    }),
    // A page started the exploration in Sprocket's window (New exploration,
    // Explore on a signal): Doodle plans it there, and takes its first look
    // when there is an idea.
    "POST /api/kobble/explorations/in-window": button((body) => {
      const joined = id(body);
      talks.window.plan(joined);
      if (startExploration(store(), joined)) void talks.begin(joined);
    }),
    // The exploration opened on its canvas: Doodle no longer plans it as in
    // Sprocket's window.
    "POST /api/kobble/explorations/on-canvas": button((body) => {
      talks.window.canvas(id(body));
    }),
    "POST /api/kobble/explorations/drop": button(async (body) => {
      on.handOffs.refuseWhileSending(field(body, "id"));
      await dropExploration(store(), field(body, "id"), prototypes);
    }),
    ...situationRoutes(button, on, { id, key }),
    ...runRoutes(button, prototypes, on.keeper, { id, key }),
    // Handed off, the exploration is done: its prototypes stop. Split it
    // (split: true) hands it off as smaller cards.
    // It only sends: what the Expert found and nobody settled goes with the
    // plan, left to the builder.
    "POST /api/kobble/explorations/hand-off": button(async (body) => {
      const exploration = id(body);
      const board = store().board(exploration);
      prototypeToHandOff(board, on.unmade(board));
      const left = openFindings(store(), exploration).map((one) => one.bolt);
      const handed = await on.handOffNow(exploration, {
        split: (body as { split?: unknown } | null)?.split === true,
      });
      return left.length > 0 ? { ...handed, leftToBolt: left } : handed;
    }),
  };
}

// The exploration and the option a prototype's branch is for.
export function branchParts(
  on: string,
): { exploration: string; key: string } | null {
  const found = /^proto\/(X-\d+)-([a-z]+\d*)(?:-\d+)?$/.exec(on);
  return found?.[1] && found[2]
    ? { exploration: found[1], key: found[2].toUpperCase() }
    : null;
}

// What moving on the old Waiting and Later needs (old-states.ts).
function oldStatesOn(options: ExplorationsOptions, handOffNow: HandOffNow) {
  return {
    store: options.store,
    signals: options.signals ?? (() => null),
    plan: (id: string) => handOffNow(id, { planned: true }),
  };
}
