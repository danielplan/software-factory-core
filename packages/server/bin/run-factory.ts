// The project's factory on this computer, as the worker the supervisor
// started (see command.ts and ../src/supervisor.ts): Kobble for the projects
// on the list, or one project's factory alone (--headless).

import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";

import {
  FACTORY_FOLDER,
  findFactory,
  listProjects,
  projectOf,
} from "@software-factory/core";

import { deviceAddress, lanKey } from "../src/app/reach.ts";
import { startHub, type StartedHub } from "../src/app/hub/start.ts";
import { startFactory, type StartedFactory } from "../src/app/start.ts";
import { keepRunning } from "../src/keep-running.ts";
import { stopOldKobbles } from "../src/old-kobbles.ts";
import { alreadyRunning, otherKobble } from "../src/owner/running.ts";
import { endForRestart, endWithSupervisor } from "../src/supervisor.ts";

// The parts that ran before the factory started again on a new Kobble: a
// list for the one project of a headless factory, and for Kobble's page the
// lists of every project, by project id, as JSON.
const RESUME = "SOFTWARE_FACTORY_RESUME";
const RESUME_PROJECTS = "SOFTWARE_FACTORY_RESUME_PROJECTS";

// The command that opens an address in the default browser.
const OPENER: Partial<Record<NodeJS.Platform, string>> = {
  darwin: "open",
  win32: "explorer",
};

keepRunning();

// Read once and taken away: nothing this process starts is told them.
const toldOnce = (name: string) => {
  const value = process.env[name];
  Reflect.deleteProperty(process.env, name);
  return value;
};
const resumeOne = (toldOnce(RESUME) ?? "").split(",").filter(Boolean);
const resumeEach = toldOnce(RESUME_PROJECTS) ?? "{}";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    port: { type: "string", default: "4300" },
    "no-open": { type: "boolean", default: false },
    // Only this computer may open it, not the owner's other devices on the
    // local network (an iPad), which otherwise may with the key.
    local: { type: "boolean", default: false },
    // Without the page, for another app that uses the factory through its
    // API; only on this computer.
    headless: { type: "boolean", default: false },
    // Which extensions run, by id, comma-separated; Factory runs anyway.
    extensions: { type: "string" },
  },
});
// A whole number from 1 to 65535: topCommand refused any other.
const port = Number(values.port);
const headless = values.headless;
const project = projectFrom(positionals, headless);
const local = values.local || headless;
const reach = { lan: !local, key: local ? "" : lanKey() };
const only = values.extensions
  ?.split(",")
  .map((id) => id.trim())
  .filter(Boolean);

let started: StartedFactory | null = null;
let hub: StartedHub | null = null;

if (headless) await startAlone();
else await startForAll();

// An app's own use of one project's factory, through its API only: the
// factory alone, on its own address.
async function startAlone(): Promise<void> {
  const folder = project ?? projectOf(resolve("."));
  const result = await startFactory({
    project: folder,
    port,
    reach,
    headless,
    ...(only ? { only } : {}),
    resume: resumeOne,
    restartFactory: (resume) => again({ [RESUME]: resume.join(",") }),
  });
  if (!result.ok) {
    console.error(`The factory for ${folder} did not start:`);
    for (const problem of result.problems) console.error(`- ${problem}`);
    process.exit(1);
  }
  started = result;
  for (const name of result.unknownSettings)
    console.warn(
      `Warning: factory.json has "${name}", which this Kobble does not know, so it does nothing. Upgrade Kobble (software-factory upgrade), or check the spelling.`,
    );
  console.log(
    `The software factory for ${folder}: ${result.address} (headless: its API only)`,
  );
  waitForEnd();
}

// Kobble for the projects on this computer's list: the project this was
// started in is on it (the first one, when the list was empty), and its
// page opens first.
async function startForAll(): Promise<void> {
  // Said before anything starts: the Kobble already running may hold the
  // port this one would take.
  const other = project && (await otherKobble(join(project, FACTORY_FOLDER)));
  if (other) {
    console.error(alreadyRunning(other));
    process.exit(1);
  }
  const result = await startHub({
    port,
    reach,
    open: project,
    ...(only ? { factory: { only } } : {}),
    resume: JSON.parse(resumeEach) as Record<string, string[]>,
    resumeOpening: resumeOne,
    restart: (resume) => again({ [RESUME_PROJECTS]: JSON.stringify(resume) }),
    clearOld: async (listening) => {
      await stopOldKobbles(listening);
    },
  });
  if (!result.ok) {
    console.error("Kobble did not start:");
    for (const problem of result.problems) console.error(`- ${problem}`);
    process.exit(1);
  }
  hub = result;
  const opened = result.opening ? `, opening ${result.opening.name}` : "";
  const count = listProjects().length;
  console.log(
    `Kobble for ${String(count)} project${count === 1 ? "" : "s"}${opened}: ${result.address}`,
  );
  const onDevices = deviceAddress(reach, result.port);
  if (onDevices)
    console.log(`On your iPad or phone, on this network: ${onDevices}`);
  waitForEnd();
  if (!values["no-open"]) openInBrowser(result.address);
}

let stopping: Promise<void> | null = null;

// Stops what the factory started, once; a second signal waits for the same.
function stopAll(): Promise<void> {
  stopping ??= Promise.resolve(started?.stop() ?? hub?.stop());
  return stopping;
}

function waitForEnd(): void {
  console.log(
    "Keep this window open. Closing it stops what the factory started.",
  );
  // Closing the window (SIGHUP) stops it the same way as Ctrl+C.
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const)
    process.on(signal, () => {
      void stopAll().then(() => process.exit(0));
    });
  // The supervisor went away without stopping this one: stop too.
  endWithSupervisor(stopAll);
}

// The project to open: a new folder for `new <name>`; otherwise the one
// whose factory is found from the folder given (or this one), or, with
// none, the project around it.
function projectFrom([first, name]: string[], alone: boolean): string | null {
  if (first === "new") {
    if (!name) {
      console.error("Name the new project: software-factory new <name>");
      process.exit(1);
    }
    const folder = resolve(name);
    mkdirSync(folder, { recursive: true });
    return folder;
  }
  const start = resolve(first ?? ".");
  const factory = findFactory(start);
  if (factory) return dirname(factory);
  // Started from nowhere in particular: Kobble opens the projects it has.
  if (!alone && first === undefined && listProjects().length > 0) return null;
  return projectOf(start);
}

// Kobble starting again on the version an update installed, in this same
// window: this one lets go of its ports and its products, tells the
// supervisor what the next one starts with (what ran is in `env`) and ends.
// The supervisor starts the next, so nothing is left behind.
async function again(env: Record<string, string>): Promise<void> {
  await stopAll();
  await endForRestart(env);
  process.exit(0);
}

function openInBrowser(url: string): void {
  const command = OPENER[process.platform] ?? "xdg-open";
  spawn(command, [url], { stdio: "ignore", detached: true }).unref();
}
