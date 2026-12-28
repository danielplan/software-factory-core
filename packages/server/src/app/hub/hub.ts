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
import { join } from "node:path";

import {
  FACTORY_FOLDER,
  listProjects,
  type Project,
} from "@software-factory/core";

import { readBody, type Route, send } from "../../http.ts";
import { type DevPage, devPageOf } from "../dev-page.ts";
import { statusOf } from "../../refused.ts";
import { PageFiles, sendFile } from "../page-build.ts";
import { type AsksToPress, asksToPress, mayPress } from "../presser.ts";
import {
  admit,
  fromThisComputer,
  lanRoutes,
  type Reach,
  THIS_COMPUTER,
} from "../reach.ts";
import { answeredDoor } from "./door-routes.ts";
import { passOn, PROJECT_PARAM, projectAsked } from "./proxy.ts";
import type { ProjectsHost } from "./projects-host.ts";

export type HubServer = {
  server: Server;
  // Where it listens, once it does.
  listening: Promise<number>;
  // The page served from its sources ends (a prototype's), when it stops.
  closeDev: () => Promise<void>;
};

type Options = {
  home: string;
  host: ProjectsHost;
  routes: Record<string, Route>;
  // The built page; none for a hub used only through its API.
  page: string | null;
  // The page's folder, served from its sources inside this server (dev-page.ts):
  // a prototype's; none otherwise.
  devPage?: string | null;
  port: number;
  reach?: Reach;
  // The project the command was started in: its factory keeps the owner
  // token that lets the owner's own assistant press the buttons. None: the
  // first project on the list.
  opening?: Project | null;
};

export function startHubServer(options: Options): HubServer {
  const reach = options.reach ?? THIS_COMPUTER;
  const page = options.page === null ? null : new PageFiles(options.page);
  const routes = { ...options.routes, ...lanRoutes(reach, options.port) };
  const server = createServer((incoming, response) => {
    void answer(incoming, response, { ...options, reach, page, routes, dev });
  });
  const dev = options.devPage ? devPageOf(options.devPage, server) : null;
  const listening = new Promise<number>((resolve, reject) => {
    server.once("error", reject);
    server.once("listening", () => {
      const address = server.address();
      resolve(typeof address === "object" && address ? address.port : 0);
    });
  });
  server.listen(options.port, reach.lan ? "0.0.0.0" : "127.0.0.1");
  const closeDev = async () => {
    await (await dev)?.close();
  };
  return { server, listening, closeDev };
}

type Context = Omit<Options, "page"> & {
  reach: Reach;
  page: PageFiles | null;
  dev: Promise<DevPage> | null;
};

async function answer(
  incoming: IncomingMessage,
  response: ServerResponse,
  context: Context,
): Promise<void> {
  const url = new URL(incoming.url ?? "/", "http://localhost");
  if (!admit(incoming, response, url, context.reach)) return;
  if (await answeredDoor(incoming, response, url, ownerReach(context))) return;
  const own = context.routes[`${incoming.method ?? "GET"} ${url.pathname}`];
  if (own) {
    await answerRoute(incoming, response, url, own, context);
    return;
  }
  if (!url.pathname.startsWith("/api/") && !isTheme(url)) {
    await sendPage(incoming, response, url, context);
    return;
  }
  // The programs on this computer reach a factory by its own token, never
  // through a device that was let in with the network's key.
  if (url.pathname.startsWith("/api/app/") && !fromThisComputer(incoming)) {
    send(response, 403, { error: "Not here." });
    return;
  }
  const asked = projectAsked(incoming, url);
  const port = portOf(context, asked);
  if (isTheme(url)) {
    await sendTheme(response, port, asked);
    return;
  }
  if (port === null) {
    send(response, 503, {
      error: "This project is not running. Start it from the project picker.",
    });
    return;
  }
  passOn(incoming, response, port, url);
}

// A file of the page: from its sources, or as it was built.
async function sendPage(
  incoming: IncomingMessage,
  response: ServerResponse,
  url: URL,
  { dev, page }: Context,
): Promise<void> {
  if (dev) (await dev).handle(incoming, response);
  else sendFile(response, page, url.pathname);
}

// A project's theme, with the files it names asked for from the same
// project (its logo's address in the stylesheet carries the project). A
// project that does not run, or stops meanwhile, has no look of its own.
async function sendTheme(
  response: ServerResponse,
  port: number | null,
  project: string | null,
): Promise<void> {
  const theme =
    port === null
      ? null
      : await fetch(`http://127.0.0.1:${String(port)}/theme.css`).catch(
          () => null,
        );
  const css = await named(theme, project);
  response.writeHead(theme?.status ?? 200, {
    "content-type": "text/css; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(css);
}

// The stylesheet's text; its files asked for from the project that is named
// (a request naming none gets the stylesheet as the first project has it).
async function named(
  theme: Response | null,
  project: string | null,
): Promise<string> {
  const css = (await theme?.text()) ?? "";
  return project === null
    ? css
    : css.replaceAll(
        "/api/theme/file?",
        `/api/theme/file?${PROJECT_PARAM}=${encodeURIComponent(project)}&`,
      );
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
  context: Context,
): Promise<void> {
  if (
    asksToPress(incoming, url) &&
    !mayPress(incoming, url, ownerReach(context))
  ) {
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

// Where the owner token is kept: the factory of the project the command was
// started in, else of the first project on the list. A hub with no project
// has none, so only the page may press.
function ownerReach(context: Context): AsksToPress {
  return {
    door: context.reach.door,
    factory: () => {
      const project = context.opening ?? listProjects(context.home)[0];
      return join(project?.folder ?? context.home, FACTORY_FOLDER);
    },
  };
}
