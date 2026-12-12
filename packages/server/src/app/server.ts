// The factory's local web server: the web interface's files, the state it
// shows (once, and as a stream of changes), and its buttons. It answers only
// whom reach.ts lets in, and buttons only from its own page (which sends
// PAGE_HEADER), so another web page cannot press them. Another program on
// this computer uses the API under /api/app/ with the factory's app token
// instead (app-api.ts). The owner's own assistant on this computer presses
// the page's buttons with the owner token, except the releases (OWNER_ONLY).

import { existsSync, readFileSync, statSync } from "node:fs";
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import { extname, join, normalize, sep } from "node:path";

import { PICTURE_TYPES } from "../coach/pictures.ts";
import { sendTheme, THEME_ROUTES } from "../theme.ts";
import { answerAgentTools, isAgentTools } from "../agent-tools.ts";
import { carriesToken, OWNER_TOKEN_FILE } from "../app-token.ts";
import { readBody, type Route, send } from "../http.ts";
import { on, optionalText, record, text } from "../asked.ts";
import type { ExtensionModule } from "../plugs/extension.ts";
import { productKeyRoutes } from "../product-keys.ts";
import { Refused } from "../refused.ts";
import type { Session } from "../session.ts";
import { answerAppApi, APP_API, type AppReach, appReachOf } from "./app-api.ts";
import { assemble, type TestsRunOn } from "./assemble.ts";
import { cacheOf, pageBuild } from "./page-build.ts";
import {
  admit,
  fromThisComputer,
  lanRoutes,
  type Reach,
  THIS_COMPUTER,
} from "./reach.ts";

export const PAGE_HEADER = "x-software-factory";
// The buttons only the page presses, even for the owner's assistant: a
// release goes out to every factory, so the owner presses it themself.
const OWNER_ONLY = /^POST \/api\/(releases|updates\/prepare-release)\b/;
// A picture from the project that a setup card shows.
const PICTURE = "/api/setup/picture";
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".woff2": "font/woff2",
};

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
  // Starts the factory again on a new Kobble, with the parts that ran; the
  // command line gives it, the tests do not.
  restartFactory?: (resume: string[]) => Promise<void>;
}): { server: Server; changed: () => void } {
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
  // The whole state, as the page shows it.
  const changed = () => {
    reconcile();
    tell(`data: ${JSON.stringify(options.session.state())}\n\n`);
  };
  const { session } = options;
  const app = assemble(
    session,
    tell,
    () => {
      changed();
    },
    options,
  );
  reconcile = app.reconcile;
  const appReach = appReachOf(session.options.project, app);
  lookers.push(() => {
    appReach.events.look();
  });
  const reach = options.reach ?? THIS_COMPUTER;
  const routes = {
    ...routesFor(session),
    ...app.routes,
    ...lanRoutes(reach, options.port),
  };
  const server = createServer((incoming, response) => {
    void answer(incoming, response, {
      routes,
      watchers,
      answers: app.answers(),
      supportTools: app.supportTools,
      page: options.page,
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
  return { server, changed };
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
  page: string | null;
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
    stream(response, context, pageBuild(context.page));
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
    await answerApi(incoming, response, context.routes, url, () =>
      byOwner(incoming, context.appReach.factory()),
    );
  }
}

async function answerApi(
  incoming: IncomingMessage,
  response: ServerResponse,
  routes: Record<string, Route>,
  url: URL,
  // Whether the owner's assistant asks, with the owner token.
  owner: () => boolean,
): Promise<void> {
  // /api/parts/<id>/start is the route "POST /api/parts/start".
  const path = url.pathname.replace(/^(\/api\/parts)\/[^/]+(\/\w+)$/, "$1$2");
  const route = routes[`${incoming.method ?? "GET"} ${path}`];
  if (!route) {
    send(response, 404, { error: "There is nothing here." });
    return;
  }
  const asked = `${incoming.method ?? "GET"} ${url.pathname}`;
  const pressed = incoming.method === "POST";
  const fromPage = incoming.headers[PAGE_HEADER] === "1";
  if (pressed && !fromPage && (OWNER_ONLY.test(asked) || !owner())) {
    send(response, 403, { error: "Only the factory's page may." });
    return;
  }
  try {
    const body = incoming.method === "POST" ? await readBody(incoming) : null;
    send(response, 200, (await route(body, url)) ?? {});
  } catch (error) {
    const refused = error instanceof Refused;
    const message = error instanceof Error ? error.message : String(error);
    send(response, refused ? 409 : 500, { error: message });
  }
}

// The owner's assistant: on this computer, with the owner token.
function byOwner(incoming: IncomingMessage, factory: string): boolean {
  return (
    fromThisComputer(incoming) &&
    carriesToken(incoming, factory, OWNER_TOKEN_FILE)
  );
}

function stream(
  response: ServerResponse,
  context: Pick<Context, "watchers">,
  build: string | null,
): void {
  response.writeHead(200, {
    "content-type": "text/event-stream",
    "cache-control": "no-store",
    connection: "keep-alive",
  });
  context.watchers.add(response);
  response.on("close", () => context.watchers.delete(response));
  response.write(": connected\n\n");
  // The build served now: a page on an older one reloads itself.
  if (build) response.write(`event: page\ndata: ${build}\n\n`);
}

function sendFile(
  response: ServerResponse,
  page: string | null,
  path: string,
): void {
  if (page === null) {
    response.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
    response.end(
      "This factory runs headless: its page is not served. Its API is under /api.",
    );
    return;
  }
  const wanted = normalize(join(page, decodeURIComponent(path)));
  const inside = wanted === page || wanted.startsWith(page + sep);
  const file =
    inside && existsSync(wanted) && statSync(wanted).isFile()
      ? wanted
      : join(page, "index.html");
  if (!existsSync(file)) {
    response.writeHead(503, { "content-type": "text/plain; charset=utf-8" });
    response.end(
      "The web interface is not built yet: run npm run build in packages/dashboard.",
    );
    return;
  }
  response.writeHead(200, {
    "content-type": TYPES[extname(file)] ?? "application/octet-stream",
    "cache-control": cacheOf(page, file),
  });
  response.end(readFileSync(file));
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
