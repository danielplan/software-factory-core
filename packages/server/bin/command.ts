// The software-factory command itself (see software-factory.ts, which
// starts it): the commands that answer and end, or the project's factory
// on this computer.

import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";

import {
  findFactory,
  listProjects,
  projectOf,
  WarmClaude,
} from "@software-factory/core";
import { allKits } from "@software-factory/kits";

import { cardCommand } from "../src/cards/command.ts";
import { kobbleCommand } from "../src/owner/command.ts";
import { prototypeCommand } from "../src/prototypes/command.ts";
import { topCommand } from "../src/top-commands.ts";
import { upgradeCommand } from "../src/upgrade/command.ts";
import { deviceAddress, lanKey } from "../src/app/reach.ts";
import { startHub, type StartedHub } from "../src/app/hub/start.ts";
import { startFactory, type StartedFactory } from "../src/app/start.ts";
import { addOnModules, KOBBLE_MODULES } from "../src/app/modules.ts";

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

// The extensions that ship with the factory: Kobble's own and the add-ons.
const modules = [...KOBBLE_MODULES, ...addOnModules()];
const extensions = modules.map((module) => module.extension);

// The board's cards, for the coding agents: answered here, then done.
if (process.argv[2] === "card") {
  const claude = new WarmClaude(process.env.CLAUDE_PATH ?? "claude");
  const code = await cardCommand(
    process.argv.slice(3),
    modules,
    process.cwd(),
    (line) => process.stdout.write(`${line}\n`),
    claude,
  );
  claude.stop();
  process.exit(code);
}

// The running factory, used by the owner's own assistant: answered here.
if (process.argv[2] === "kobble")
  process.exit(await kobbleCommand(process.argv.slice(3)));

// A card's prototype, in its own copy of the code: answered here, then done.
if (process.argv[2] === "prototype")
  process.exit(await prototypeCommand(process.argv.slice(3)));

// Help, the knowledge base's checks, and words that are no command: answered
// here, then done (never taken for a folder to start the factory in).
const answered = await topCommand(process.argv.slice(2));
if (answered !== null) process.exit(answered);

// The project's factory, brought to this core's version: done, then exit.
if (process.argv[2] === "upgrade")
  process.exit(
    await upgradeCommand(process.cwd(), {
      kits: allKits,
      extensions,
    }),
  );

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
    resume: (process.env[RESUME] ?? "").split(",").filter(Boolean),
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
  const result = await startHub({
    port,
    reach,
    open: project,
    ...(only ? { factory: { only } } : {}),
    resume: JSON.parse(process.env[RESUME_PROJECTS] ?? "{}") as Record<
      string,
      string[]
    >,
    resumeOpening: (process.env[RESUME] ?? "").split(",").filter(Boolean),
    restart: (resume) => again({ [RESUME_PROJECTS]: JSON.stringify(resume) }),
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

function waitForEnd(): void {
  console.log(
    "Keep this window open. Closing it stops what the factory started.",
  );
  // Closing the window (SIGHUP) stops it the same way as Ctrl+C.
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const)
    process.on(signal, () => {
      void (started?.stop() ?? hub?.stop())?.then(() => process.exit(0));
    });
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
// window: this one lets go of its ports and its products, the new one
// starts them again (what ran is in `env`), and this one waits for it and
// ends with it.
async function again(env: Record<string, string>): Promise<void> {
  await (started?.stop() ?? hub?.stop());
  const next = spawn(
    process.execPath,
    [
      ...process.execArgv,
      ...process.argv.slice(1).filter((arg) => arg !== "--no-open"),
      "--no-open",
    ],
    { stdio: "inherit", env: { ...process.env, ...env } },
  );
  next.on("exit", (code) => process.exit(code ?? 0));
}

function openInBrowser(url: string): void {
  const command = OPENER[process.platform] ?? "xdg-open";
  spawn(command, [url], { stdio: "ignore", detached: true }).unref();
}
