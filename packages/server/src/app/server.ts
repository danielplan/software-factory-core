// The factory's local web server: the web interface's files, the state it
// shows (once, and as a stream of changes), and its buttons. It answers only
// whom reach.ts lets in, and buttons only from its own page (which sends
// its key in PAGE_HEADER) or the owner's assistant (presser.ts). Another program on
// this computer uses the API under /api/app/ with the factory's app token
// instead (app-api.ts).

import { errorSaid, logEvent } from "@software-factory/core";
import { existsSync, readFileSync } from "node:fs";
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import { extname } from "node:path";

import { PICTURE_TYPES } from "../coach/pictures.ts";
import { sendTheme, THEME_ROUTES } from "../theme.ts";
import { answerAgentTools, isAgentTools } from "../agent-tools.ts";
import { readBody, type Route, send } from "../http.ts";
import { on, optionalText, record, text } from "../asked.ts";
import type { ExtensionModule } from "../plugs/extension.ts";
import { caughtByServer } from "../own-errors.ts";
import { productKeyRoutes } from "../product-keys.ts";
import { Refused, statusOf } from "../refused.ts";
import type { Session } from "../session.ts";
import { aiModelCatalog } from "../ai-models.ts";
import { activityTo, type Started, whenStateChanges } from "./activity.ts";
import { answerAppApi, APP_API, type AppReach, appReachOf } from "./app-api.ts";
import { assemble, type TestsRunOn } from "./assemble.ts";
import { PageFiles, sendFile, UPDATING } from "./page-build.ts";
import type { RestartSeat } from "../updates/session-updates.ts";
import { asksToPress, mayPress } from "./presser.ts";
import {
  admit,
  fromThisComputer,
  lanRoutes,
  type Reach,
  THIS_COMPUTER,
} from "./reach.ts";

// A picture from the project that a setup card shows.
const PICTURE = "/api/setup/picture";

export function startServer(options: {
  session: Session;
  // The extension modules it serves, each while it is installed: Kobble's
  // own and the add-ons (stand-ins in the tests).
  modules: ExtensionModule[];
  // The built web interface (index.html and its files); none when the
  // factory runs headless, used only through its API.
  page: string | null;
  port: number;
  // Who besides this computer may reach it (none in the tests).
  reach?: Reach;
  // What persona tests run on (stand-ins in the tests).
  testsRunOn?: TestsRunOn;
  // Where this factory asks for Kobble to start again on a new version; none
  // where it cannot.
  restart?: Pick<RestartSeat, "restarts" | "name" | "onDisk">;
}): Started {
  const watchers = new Set<ServerResponse>();
  // Who else looks at every change: the app API's stream (app-api.ts).
  const lookers: (() => void)[] = [];
  const tell = (event: string) => {
    for (const response of watchers) response.write(event);
    for (const look of lookers) look();
  };
  // What is installed may have changed: each extension's background work
  // follows it.
  let reconcile = () => {};
  // The whole state, as the page shows it; sent only when it differs from
  // the last one, not counting the jobs' lines (they go as `activity`).
  const send = whenStateChanges(() => options.session.state(), tell);
  const changed = () => {
    reconcile();
    send();
  };
  const { session } = options;
  const app = assemble(
    session,
    tell,
    { stateChanged: changed, activity: activityTo(watchers) },
    withEnding(options, tell),
  );
  reconcile = app.reconcile;
  const appReach = appReachOf(session.options.project, app);
  lookers.push(() => {
    appReach.events.look();
  });
  const reach = options.reach ?? THIS_COMPUTER;
  const routes = app.pressable({
    ...routesFor(session),
    ...app.routes,
    ...lanRoutes(reach, options.port),
  });
  // The page as it is now: an update replaces its files before the factory
  // starts again, so the factory keeps what it started with.
  const page = options.page === null ? null : new PageFiles(options.page);
  const server = createServer((incoming, response) => {
    void answer(incoming, response, {
      routes,
      watchers,
      answers: app.answers(),
      supportTools: app.supportTools,
      page,
      session,
      reach,
      appReach,
    });
  });
  server.on("listening", () => {
    listening(server, session, app);
  });
  server.on("close", app.close);
  server.listen(options.port, reach.lan ? "0.0.0.0" : "127.0.0.1");
  return { server, changed, activity: activityTo(watchers) };
}

// The server's options, with a restart telling its pages right before it.
function withEnding<
  T extends {
    restart?: Pick<RestartSeat, "restarts" | "name" | "onDisk">;
  },
>({ restart, ...rest }: T, tell: (event: string) => void) {
  if (!restart) return rest;
  const ending = () => {
    tell(UPDATING);
  };
  return { ...rest, restart: { ...restart, ending } };
}

// The server listens: the kobolds' tools at its address, then the rest begins.
function listening(
  server: Server,
  session: Session,
  app: ReturnType<typeof assemble>,
): void {
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const base = `http://localhost:${String(port)}/api`;
  session.serveToolsAt(base);
  app.listen(base);
  session.begin();
  app.start();
}

function routesFor(session: Session): Record<string, Route> {
  const launcher = () => session.launcherOrRefuse();
  const part = (url: URL) =>
    decodeURIComponent(url.pathname.split("/")[3] ?? "");
  return {
    "GET /api/state": () => session.state(),
    "GET /api/ai/models": () => aiModelCatalog(session.options.codex),
    "POST /api/setup/say": (body) =>
      session.coach.say(text(body, "text"), optionalText(body, "spokenIn")),
    "POST /api/setup/draft": (body) => {
      session.ownerChangesDraft(
        body as Parameters<Session["ownerChangesDraft"]>[0],
      );
    },
    "POST /api/setup/build": () => session.build(),
    "POST /api/ideas": (body) => ({
      id: session.ideasOrRefuse().create(text(body, "text")),
    }),
    "POST /api/ideas/say": (body) =>
      session
        .ideasOrRefuse()
        .say(
          text(body, "id"),
          text(body, "text"),
          optionalText(body, "spokenIn"),
        ),
    "POST /api/ideas/draft": (body) => {
      session
        .ideasOrRefuse()
        .ownerChange(
          text(body, "id"),
          body as Parameters<Session["ownerChangesDraft"]>[0],
        );
    },
    "POST /api/ideas/ready": (body) => {
      session.ideasOrRefuse().ready(text(body, "id"));
    },
    "POST /api/ideas/discard": (body) => {
      session.ideasOrRefuse().discard(text(body, "id"));
    },
    "POST /api/setup/open": () => {
      session.openFactory();
    },
    "POST /api/add-ons": (body) => {
      session.switchAddOn(text(body, "id"), on(body));
    },
    "POST /api/settings": (body) =>
      session.saveSettings(text(body, "group"), record(body, "values")),
    "POST /api/parts/start": (_b, url) => launcher().start(part(url)),
    "POST /api/parts/stop": (_b, url) => launcher().stop(part(url)),
    "POST /api/parts/restart": (_b, url) => launcher().restart(part(url)),
    ...productKeyRoutes(session),
    "POST /api/start-all": () => launcher().startAll(),
    "POST /api/stop-all": () => launcher().stopAll(),
  };
}

type Context = {
  routes: Record<string, Route>;
  watchers: Set<ServerResponse>;
  // What the installed extensions answer themselves.
  answers: ReturnType<ReturnType<typeof assemble>["answers"]>;
  supportTools: Parameters<typeof answerAgentTools>[3]["supportTools"];
  page: PageFiles | null;
  session: Session;
  reach: Reach;
  appReach: AppReach;
};

async function answer(
  incoming: IncomingMessage,
  response: ServerResponse,
  context: Context,
): Promise<void> {
  const url = new URL(incoming.url ?? "/", "http://localhost");
  const own = context.answers.find((one) => one.matches(incoming, url));
  if (!admit(incoming, response, url, context.reach, own?.devices === true))
    return;
  if (url.pathname.startsWith(APP_API)) {
    await answerAppApi(
      incoming,
      response,
      url,
      context.appReach,
      fromThisComputer(incoming),
    );
    return;
  }
  if (url.pathname === "/api/events") {
    stream(response, context);
  } else if (own) {
    await own.answer(incoming, response, url);
  } else if (isAgentTools(incoming, url)) {
    await answerAgentTools(incoming, response, url, context);
  } else if (url.pathname === PICTURE) {
    sendPicture(response, context.session, url.searchParams.get("path"));
  } else if (THEME_ROUTES.has(url.pathname)) {
    sendTheme(response, context.session.options.project, url);
  } else if (!url.pathname.startsWith("/api/")) {
    sendFile(response, context.page, url.pathname);
  } else {
    await answerApi(incoming, response, context, url);
  }
}

// A mistake in the code, which no route meant to answer with.
const isMistake = (error: unknown): boolean =>
  error instanceof TypeError ||
  error instanceof ReferenceError ||
  error instanceof RangeError;

// What a route refused, or what went wrong in it, in the log.
function logRefusal(path: string, error: unknown): void {
  logEvent({
    what: error instanceof Refused ? "refused" : "kobble.error",
    why: errorSaid(error),
    step: path,
  });
}

async function answerApi(
  incoming: IncomingMessage,
  response: ServerResponse,
  { routes, appReach, reach }: Pick<Context, "routes" | "appReach" | "reach">,
  url: URL,
): Promise<void> {
  // /api/parts/<id>/start is the route "POST /api/parts/start".
  const path = url.pathname.replace(/^(\/api\/parts)\/[^/]+(\/\w+)$/, "$1$2");
  const route = routes[`${incoming.method ?? "GET"} ${path}`];
  if (!route) {
    send(response, 404, { error: "There is nothing here." });
    return;
  }
  if (
    asksToPress(incoming, url) &&
    !mayPress(incoming, url, { factory: appReach.factory, door: reach.door })
  ) {
    send(response, 403, { error: "Only the factory's page may." });
    return;
  }
  try {
    const body = incoming.method === "POST" ? await readBody(incoming) : null;
    send(response, 200, (await route(body, url)) ?? {});
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logRefusal(url.pathname, error);
    if (isMistake(error)) caughtByServer(error);
    send(response, statusOf(error), { error: message });
  }
}

function stream(
  response: ServerResponse,
  context: Pick<Context, "watchers" | "page">,
): void {
  response.writeHead(200, {
    "content-type": "text/event-stream",
    "cache-control": "no-store",
    connection: "keep-alive",
  });
  context.watchers.add(response);
  response.on("close", () => context.watchers.delete(response));
  response.write(": connected\n\n");
  // The build served now: a page on an older one reloads itself. Said
  // empty when there is none, so a page covered for an update still hears
  // that a factory answers again.
  response.write(`event: page\ndata: ${context.page?.build() ?? ""}\n\n`);
}

function sendPicture(
  response: ServerResponse,
  session: Session,
  path: string | null,
): void {
  const file = path ? session.picture(path) : null;
  if (!file || !existsSync(file)) {
    send(response, 404, { error: "There is no such picture." });
    return;
  }
  response.writeHead(200, {
    "content-type":
      PICTURE_TYPES[extname(file).toLowerCase()] ?? "application/octet-stream",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  response.end(readFileSync(file));
}
