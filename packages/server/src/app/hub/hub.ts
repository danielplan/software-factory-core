// Kobble for several projects: one page, one address, and a factory for
// each project running in this process on a port of its own. The hub
// answers the page and the list of projects; every other request names its
// project (?project=<id>, or the x-kobble-project header) and is passed on
// to that project's factory as it is. Without a name it goes to the first
// project that runs, so an address written before there were projects
// still works. Who may reach it, and who may press a button, are the
// factory's rules as before (reach.ts, presser.ts), asked here once.

import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";

import { listProjects } from "@software-factory/core";

import { readBody, type Route, send } from "../../http.ts";
import { statusOf } from "../../refused.ts";
import { PageFiles, sendFile } from "../page-build.ts";
import { PAGE_HEADER } from "../presser.ts";
import {
  admit,
  fromThisComputer,
  lanRoutes,
  type Reach,
  THIS_COMPUTER,
} from "../reach.ts";
import { passOn, PROJECT_PARAM, projectAsked } from "./proxy.ts";
import type { ProjectsHost } from "./projects-host.ts";

export type HubServer = {
  server: Server;
  // Where it listens, once it does.
  listening: Promise<number>;
};

type Options = {
  home: string;
  host: ProjectsHost;
  routes: Record<string, Route>;
  // The built page; none for a hub used only through its API.
  page: string | null;
  port: number;
  reach?: Reach;
};

export function startHubServer(options: Options): HubServer {
  const reach = options.reach ?? THIS_COMPUTER;
  const page = options.page === null ? null : new PageFiles(options.page);
  const routes = { ...options.routes, ...lanRoutes(reach, options.port) };
  const server = createServer((incoming, response) => {
    void answer(incoming, response, { ...options, reach, page, routes });
  });
  const listening = new Promise<number>((resolve, reject) => {
    server.once("error", reject);
    server.once("listening", () => {
      const address = server.address();
      resolve(typeof address === "object" && address ? address.port : 0);
    });
  });
  server.listen(options.port, reach.lan ? "0.0.0.0" : "127.0.0.1");
  return { server, listening };
}

type Context = Omit<Options, "page"> & {
  reach: Reach;
  page: PageFiles | null;
};

async function answer(
  incoming: IncomingMessage,
  response: ServerResponse,
  context: Context,
): Promise<void> {
  const url = new URL(incoming.url ?? "/", "http://localhost");
  if (!admit(incoming, response, url, context.reach)) return;
  const own = context.routes[`${incoming.method ?? "GET"} ${url.pathname}`];
  if (own) {
    await answerRoute(incoming, response, url, own);
    return;
  }
  if (!url.pathname.startsWith("/api/") && !isTheme(url)) {
    sendFile(response, context.page, url.pathname);
    return;
  }
  // The programs on this computer reach a factory by its own token, never
  // through a device that was let in with the network's key.
  if (url.pathname.startsWith("/api/app/") && !fromThisComputer(incoming)) {
    send(response, 403, { error: "Not here." });
    return;
  }
  const port = portOf(context, projectAsked(incoming, url));
  if (port === null && isTheme(url)) {
    // A project that does not run has no look of its own yet.
    response.writeHead(200, { "content-type": "text/css; charset=utf-8" });
    response.end("");
    return;
  }
  if (port === null) {
    send(response, 503, {
      error: "This project is not running. Start it from the project picker.",
    });
    return;
  }
  const asked = projectAsked(incoming, url);
  if (isTheme(url) && asked !== null) await sendTheme(response, port, asked);
  else passOn(incoming, response, port, url);
}

// A project's theme, with the files it names asked for from the same
// project (its logo's address in the stylesheet carries the project).
async function sendTheme(
  response: ServerResponse,
  port: number,
  project: string,
): Promise<void> {
  const theme = await fetch(`http://127.0.0.1:${String(port)}/theme.css`);
  const css = (await theme.text()).replaceAll(
    "/api/theme/file?",
    `/api/theme/file?${PROJECT_PARAM}=${encodeURIComponent(project)}&`,
  );
  response.writeHead(theme.status, {
    "content-type": "text/css; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(css);
}

function isTheme(url: URL): boolean {
  return url.pathname === "/theme.css";
}

// The port of the project asked for, else the first that runs.
function portOf(context: Context, asked: string | null): number | null {
  if (asked !== null) return context.host.reach(asked)?.port ?? null;
  for (const project of listProjects(context.home)) {
    const reach = context.host.reach(project.id);
    if (reach) return reach.port;
  }
  return null;
}

async function answerRoute(
  incoming: IncomingMessage,
  response: ServerResponse,
  url: URL,
  route: Route,
): Promise<void> {
  if (incoming.method === "POST" && incoming.headers[PAGE_HEADER] !== "1") {
    send(response, 403, { error: "Only the factory's page may." });
    return;
  }
  try {
    const body = incoming.method === "POST" ? await readBody(incoming) : null;
    send(response, 200, (await route(body, url)) ?? {});
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    send(response, statusOf(error), { error: message });
  }
}
