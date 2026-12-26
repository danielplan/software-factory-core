// Starts a project's factory on this computer: its session and its server,
// with Kobble's extensions and kits. The software-factory command starts it
// this way, and so can another app that embeds the factory: it may say
// which extensions run (`only`), bring kits and extension modules of its
// own, and leave the page out (headless), using the factory through its
// API. What keeps the factory from starting comes back as problems, in
// plain words, rather than only printed.

import { readFileSync } from "node:fs";
import type { Server } from "node:http";
import { join } from "node:path";

import {
  type Claude,
  Codex,
  FACTORY_FOLDER,
  hasFactory,
  type Kit,
  kobbleHome,
  WarmClaude,
} from "@software-factory/core";
import { allKits } from "@software-factory/kits";
import { templateFolder } from "@software-factory/knowledge-base";
import { guidesFolder, templatesFolder } from "@software-factory/skills";

import { appToken } from "../app-token.ts";
import { noteFactory } from "../known-folders.ts";
import {
  alreadyRunning,
  forgetRunning,
  keepRunning,
  otherKobble,
} from "../owner/running.ts";
import type { Cli } from "../github-cli.ts";
import { computerTools } from "../installables.ts";
import { withMemory } from "../memory/agents.ts";
import { playwrightBrowser } from "../kobble/browser.ts";
import { type ExtensionModule, setupsOf } from "../plugs/extension.ts";
import { Refused } from "../refused.ts";
import { Session } from "../session.ts";
import type { TestsRunOn } from "./assemble.ts";
import { addOnModules, KOBBLE_MODULES } from "./modules.ts";
import { type Reach, THIS_COMPUTER } from "./reach.ts";
import { startServer } from "./server.ts";

// Kobble's page, built (packages/dashboard/dist, bundled the same way in a
// release).
export const PAGE = join(
  import.meta.dirname,
  "..",
  "..",
  "..",
  "dashboard",
  "dist",
);

export type FactoryStart = {
  // The project: its factory folder (factory/) is used.
  project: string;
  // Where it listens; 0: a free port. None: 4300.
  port?: number;
  // Which extensions run, by id, whatever the company file says; the ones
  // always needed (Factory) run anyway. None: as the company file says.
  only?: string[];
  // Kits of the app's own, asked before Kobble's to recognise a product;
  // Kobble's stay there too.
  kits?: Kit[];
  // Extension modules of the app's own, in the same shape as Kobble's and
  // put together with the same checks (needs, slots, one id each).
  extensions?: ExtensionModule[];
  // Without the page: the factory is used only through its API, and the
  // project must have its factory already (setting one up needs the page).
  headless?: boolean;
  // Who besides this computer may reach it. None: only this computer.
  reach?: Reach;
  // Claude Code as the factory's kobolds use it. None: the one on this
  // computer (CLAUDE_PATH, or `claude`).
  claude?: Claude & { stop?: () => void };
  // Codex app-server runner. None: start it with CODEX_PATH or `codex`.
  codex?: Claude &
    Partial<Pick<Codex, "models" | "status">> & { stop?: () => void };
  // The parts to start once it runs, by id (those that ran before the
  // factory started again on a new Kobble).
  resume?: string[];
  // Starts the factory again on a new Kobble, with the parts that ran (the
  // command gives it).
  restartFactory?: (resume: string[]) => Promise<void>;
};

export type StartedFactory = {
  ok: true;
  // Where it answers (http://localhost:<port>), its API under /api.
  address: string;
  port: number;
  // The factory's app token, for its API under /api/app/ (sent as
  // Authorization: Bearer <token>).
  token: string;
  // Settings in factory.json this Kobble does not know, by full name
  // ("prototype.situations"): it dropped them; a warning, not a failure.
  unknownSettings: string[];
  // The parts running now, by id: what to start again after a new Kobble.
  runningParts: () => string[];
  // Stops what the factory started (its parts, its background work, its
  // agents) and lets go of the port.
  stop: () => Promise<void>;
};

export type NotStarted = { ok: false; problems: string[] };

// What the tests put in place of GitHub and of the apps persona tests use.
type StandIns = { cli?: Cli; testsRunOn?: TestsRunOn };

// And what the hub tells each project's factory: where its page is.
type Inside = StandIns & { pageAt?: () => string };

export function startFactory(
  options: FactoryStart,
): Promise<StartedFactory | NotStarted> {
  return startWith(options, {});
}

export async function startWith(
  options: FactoryStart,
  standIns: Inside,
): Promise<StartedFactory | NotStarted> {
  const modules = [
    ...KOBBLE_MODULES,
    ...addOnModules(standIns.cli),
    ...(options.extensions ?? []),
  ];
  const why = await whyNot(options);
  if (why !== null) return notStarted(why);
  // Every agent gets the project's shared memory (memory/agents.ts).
  const claude = withMemory(
    options.claude ?? new WarmClaude(process.env.CLAUDE_PATH ?? "claude"),
  );
  const codex = withMemory(options.codex ?? new Codex());
  const opened = openSession(options, modules, claude, codex);
  if (!opened.ok) return opened;
  const { session } = opened;
  const { server, changed } = startServer({
    ...serverOptions(options),
    session,
    modules,
    ...standIns,
  });
  opened.follow(changed);
  const factory = join(options.project, FACTORY_FOLDER);
  const stop = stopper(session, [claude, codex], server, () => {
    forgetRunning(factory);
  });
  const failed = await listening(server);
  if (failed !== null) {
    await stop();
    return notStarted(`The factory cannot listen: ${failed}`);
  }
  resumeParts(session, options.resume ?? []);
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const token = appToken(factory);
  keepRunning(factory, port, standIns.pageAt?.());
  // The hub tidies this project's copies while its factory is closed.
  noteFactory(kobbleHome(), options.project);
  return {
    ok: true,
    address: `http://localhost:${String(port)}`,
    port,
    token,
    unknownSettings: unknownSettingsOf(session),
    runningParts: () => runningPartsOf(session),
    stop,
  };
}

// What keeps the factory from starting at all, said before anything does:
// headless with no factory to use, or a Kobble that serves the project
// already (a second builder would work the same cards in the same copies).
async function whyNot(options: FactoryStart): Promise<string | null> {
  const factory = join(options.project, FACTORY_FOLDER);
  if (options.headless && !hasFactory(factory))
    return `There is no factory in ${options.project} yet: set it up with its page first (software-factory, there).`;
  const other = await otherKobble(factory);
  return other === null ? null : alreadyRunning(other);
}

// The settings in factory.json this Kobble dropped, as the state tells them.
function unknownSettingsOf(session: Session): string[] {
  const state = session.state();
  return state.mode === "factory" ? state.unknownSettings : [];
}

// What the server takes from the start: its page (none headless), its
// port, who may reach it, and how it starts again on a new Kobble.
function serverOptions(options: FactoryStart) {
  return {
    page: options.headless ? null : PAGE,
    port: options.port ?? 4300,
    reach: options.reach ?? THIS_COMPUTER,
    ...(options.restartFactory
      ? { restartFactory: options.restartFactory }
      : {}),
  };
}

// The ids of the parts running now.
function runningPartsOf(session: Session): string[] {
  try {
    return session
      .launcherOrRefuse()
      .state()
      .filter((part) => part.light === "running")
      .map((part) => part.id);
  } catch {
    return [];
  }
}

// Starts the parts that ran before the factory started again.
function resumeParts(session: Session, ids: string[]): void {
  for (const id of ids)
    void session
      .launcherOrRefuse()
      .start(id)
      .catch(() => {});
}

// The session, or what keeps it from opening (headless, any problem does:
// nobody would see it on a page). `follow` gives it the server's telling
// of changes, once there is a server.
function openSession(
  options: FactoryStart,
  modules: ExtensionModule[],
  claude: Claude & { stop?: () => void },
  codex: Claude &
    Partial<Pick<Codex, "models" | "status">> & { stop?: () => void },
):
  | { ok: true; session: Session; follow: (changed: () => void) => void }
  | NotStarted {
  let changed = () => {};
  let session: Session;
  try {
    session = sessionFor(options, modules, claude, codex, () => {
      changed();
    });
  } catch (error) {
    claude.stop?.();
    codex.stop?.();
    if (error instanceof Refused) return notStarted(error.message);
    throw error;
  }
  const problems = session.problems();
  if (options.headless && problems.length > 0) {
    session.close();
    claude.stop?.();
    codex.stop?.();
    return { ok: false, problems };
  }
  return {
    ok: true,
    session,
    follow: (told) => {
      changed = told;
    },
  };
}

// Null once the server listens, or why it cannot.
function listening(server: Server): Promise<string | null> {
  return new Promise((resolve) => {
    server.once("listening", () => {
      resolve(null);
    });
    server.once("error", (error) => {
      resolve(error.message);
    });
  });
}

// Stops what the factory started and lets go of the port.
function stopper(
  session: Session,
  runners: { stop?: () => void }[],
  server: Server,
  forget: () => void,
): () => Promise<void> {
  return async () => {
    forget();
    await session.plugged.closing();
    // Claude Code goes even when something else would not stop cleanly: a
    // kobold left running would outlive the factory.
    try {
      session.close();
    } finally {
      for (const runner of runners) runner.stop?.();
    }
    server.closeAllConnections();
    await new Promise<void>((resolve) => {
      server.close(() => {
        resolve();
      });
    });
  };
}

function notStarted(problem: string): NotStarted {
  return { ok: false, problems: [problem] };
}

function sessionFor(
  options: FactoryStart,
  modules: ExtensionModule[],
  claude: Claude,
  codex: Claude & Partial<Pick<Codex, "models" | "status">>,
  onChange: () => void,
): Session {
  return new Session({
    project: options.project,
    available: {
      extensions: modules.map((module) => module.extension),
      kits: [...(options.kits ?? []), ...allKits],
      ...(options.only ? { only: options.only } : {}),
    },
    templates: {
      knowledgeBase: templateFolder,
      agents: join(templatesFolder, "AGENTS.md"),
    },
    onChange,
    coach: {
      claude,
      guide: readFileSync(join(guidesFolder, "setup-coach.md"), "utf8"),
      ideaGuide: readFileSync(join(guidesFolder, "idea-coach.md"), "utf8"),
      // The setup plug: each tracker add-on's own setup.
      trackers: setupsOf(modules),
      builderBrowser: playwrightBrowser,
    },
    codex,
    tools: computerTools(),
  });
}
