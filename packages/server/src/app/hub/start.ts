// Starts Kobble for the projects on this computer's list: the hub on one
// port, and each project's factory (startWith, as an app that embeds one
// project starts it) on a port of its own that only the hub reaches. The
// project the command was started in is put on the list first, so a team
// that used one factory before finds it as the first project, nothing
// done by hand.

import {
  addProject,
  kobbleHome,
  listProjects,
  type Project,
} from "@software-factory/core";
import { PAGE, type FactoryStart, startWith } from "../start.ts";
import { THIS_COMPUTER, type Reach } from "../reach.ts";
import { cloneWithGit, type Fetcher } from "./fetch-repo.ts";
import { startHubServer } from "./hub.ts";
import { ProjectsHost } from "./projects-host.ts";
import { type RestartReason, Restarts } from "../../updates/restarts.ts";
import { hubRoutes } from "./routes.ts";
import { ProjectsTidying, type TidyingOptions } from "./tidy-projects.ts";

export type HubStart = {
  // Kobble's home folder, where the list is kept. None: the computer's.
  home?: string;
  port?: number;
  reach?: Reach;
  // The folder the command was started in: it joins the list when it is
  // not on it, and its page opens first.
  open?: string | null;
  // Without the page, for the tests.
  page?: string | null;
  // What each project's factory is started with: the extensions that run,
  // the app's own kits and modules, Claude Code (one for each project when
  // none is given).
  factory?: Pick<FactoryStart, "only" | "kits" | "extensions" | "claude">;
  // The parts each project had running before Kobble started again, by
  // project id.
  resume?: Record<string, string[]>;
  // The same for the project the command started in, from a Kobble that
  // kept only one project's list (the one before projects).
  resumeOpening?: string[];
  // Starts Kobble again on a new version, with the parts that run, by
  // project id, and why (the command gives it).
  restart?: (
    resume: Record<string, string[]>,
    reason: RestartReason,
  ) => Promise<void>;
  // How long a restart waits between two looks at the kobolds (the tests).
  restartWaitMs?: number;
  // Stops what an earlier Kobble left running for the port it listens on,
  // once it does (the command gives it; none in the tests).
  clearOld?: (port: number) => Promise<void>;
  // Fetches a repository from a link (git clone; a stand-in in the tests).
  fetcher?: Fetcher;
  standIns?: Pick<
    Parameters<typeof startWith>[1],
    "cli" | "testsRunOn" | "onDisk"
  >;
  // How the hub tidies the projects' copies (tidy-projects.ts); false: it
  // does not (the tests of other parts).
  tidying?: Partial<Omit<TidyingOptions, "home">> | false;
};

export type StartedHub = {
  ok: true;
  address: string;
  port: number;
  // The project the command started in; none when there was no folder.
  opening: Project | null;
  // The token of a project's factory, for its API under /api/app/.
  tokenOf: (id: string) => string | null;
  stop: (why: string) => Promise<void>;
};

export async function startHub(
  options: HubStart,
): Promise<StartedHub | { ok: false; problems: string[] }> {
  const home = options.home ?? kobbleHome();
  const opening = options.open ? addProject(home, options.open) : null;
  let address = "";
  // Each project's factory notes the hub's page, to tell a second Kobble.
  const { host, restarts } = hostFor(options, home, () => address);
  const { routes, startAll } = hubRoutes({
    home,
    host,
    fetcher: options.fetcher ?? cloneWithGit,
    opening: () => opening?.id ?? null,
    resume: (id) =>
      options.resume?.[id] ??
      (id === opening?.id ? options.resumeOpening : undefined) ??
      [],
  });
  const hub = startHubServer({
    home,
    host,
    routes,
    page: options.page === undefined ? PAGE : options.page,
    devPage: process.env.KOBBLE_DEV_PAGE ?? null,
    port: options.port ?? 4300,
    opening,
    ...(options.reach ? { reach: options.reach } : {}),
  });
  let port: number;
  try {
    port = await hub.listening;
    address = `http://localhost:${String(port)}`;
  } catch (error) {
    return {
      ok: false,
      problems: [cannotListen(error)],
    };
  }
  await options.clearOld?.(port).catch(() => undefined);
  await startAll();
  const tidying = tidyingOf(home, options.tidying);
  return {
    ok: true,
    address,
    port,
    opening,
    tokenOf: (id) => host.reach(id)?.token ?? null,
    stop: async (why) => {
      tidying?.stop();
      restarts?.close();
      await host.stopAll(why);
      await hub.closeDev();
      hub.server.closeAllConnections();
      await new Promise<void>((resolve) => {
        hub.server.close(() => {
          resolve();
        });
      });
    },
  };
}

const cannotListen = (error: unknown): string =>
  `Kobble cannot listen: ${error instanceof Error ? error.message : String(error)}`;

// The hub's tidying of every known project's copies, started now.
function tidyingOf(
  home: string,
  options: HubStart["tidying"],
): ProjectsTidying | null {
  if (options === false) return null;
  const tidying = new ProjectsTidying({ home, ...options });
  tidying.start();
  return tidying;
}

// Kobble starts again as a whole, so the hub decides when, with what runs
// in every project; none where it cannot.
function restartsFor(options: HubStart, home: string): Restarts | null {
  const { restart } = options;
  if (!restart) return null;
  return new Restarts({
    restart: async ([reason], running) => {
      const ids = new Map(
        listProjects(home).map((one) => [one.folder, one.id]),
      );
      await restart(
        Object.fromEntries(
          running.flatMap(({ folder, parts }) => {
            const id = ids.get(folder);
            return id ? [[id, parts]] : [];
          }),
        ),
        reason,
      );
    },
    ...(options.restartWaitMs ? { waitMs: options.restartWaitMs } : {}),
  });
}

const doorOf = ({ reach }: HubStart) =>
  reach?.door ? { door: reach.door } : {};

// The projects' factories, each started the way an app that embeds one
// project starts it, on a port only the hub reaches.
function hostFor(options: HubStart, home: string, page: () => string) {
  const restarts = restartsFor(options, home);
  const host = new ProjectsHost((project, resume) =>
    startWith(
      {
        project: project.folder,
        port: 0,
        // Its own port answers any program too, so it asks for the key as well.
        reach: { ...THIS_COMPUTER, ...doorOf(options) },
        resume,
        ...options.factory,
      },
      {
        ...options.standIns,
        pageAt: page,
        name: project.name,
        ...(restarts ? { restarts } : {}),
      },
    ),
  );
  return { host, restarts };
}
