// The software-factory command itself (see software-factory.ts, which
// starts it): the commands that answer and end, or the project's factory
// on this computer.

import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";

import { findFactory, projectOf, WarmClaude } from "@software-factory/core";
import { allKits } from "@software-factory/kits";

import { cardCommand } from "../src/cards/command.ts";
import { kobbleCommand } from "../src/owner/command.ts";
import { prototypeCommand } from "../src/prototypes/command.ts";
import { topCommand } from "../src/top-commands.ts";
import { upgradeCommand } from "../src/upgrade/command.ts";
import { deviceAddress, lanKey } from "../src/app/reach.ts";
import { startFactory, type StartedFactory } from "../src/app/start.ts";
import { addOnModules, KOBBLE_MODULES } from "../src/app/modules.ts";

// The parts that ran before the factory started again on a new Kobble.
const RESUME = "SOFTWARE_FACTORY_RESUME";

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
const project = projectFrom(positionals);
const headless = values.headless;
const local = values.local || headless;
const reach = { lan: !local, key: local ? "" : lanKey() };
const only = values.extensions
  ?.split(",")
  .map((id) => id.trim())
  .filter(Boolean);

let started: StartedFactory | null = null;
const result = await startFactory({
  project,
  port,
  reach,
  headless,
  ...(only ? { only } : {}),
  resume: (process.env[RESUME] ?? "").split(",").filter(Boolean),
  restartFactory,
});
if (!result.ok) {
  console.error(`The factory for ${project} did not start:`);
  for (const problem of result.problems) console.error(`- ${problem}`);
  process.exit(1);
}
started = result;
for (const name of result.unknownSettings)
  console.warn(
    `Warning: factory.json has "${name}", which this Kobble does not know, so it does nothing. Upgrade Kobble (software-factory upgrade), or check the spelling.`,
  );

console.log(
  `The software factory for ${project}: ${result.address}${headless ? " (headless: its API only)" : ""}`,
);
const onDevices = deviceAddress(reach, port);
if (onDevices)
  console.log(`On your iPad or phone, on this network: ${onDevices}`);
console.log(
  "Keep this window open. Closing it stops what the factory started.",
);
if (!values["no-open"] && !headless) openInBrowser(result.address);

// Closing the window (SIGHUP) stops it the same way as Ctrl+C.
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const)
  process.on(signal, () => {
    void result.stop().then(() => process.exit(0));
  });

// The project to open: a new folder for `new <name>`; otherwise the one
// whose factory is found from the folder given (or this one), or, with
// none, the project around it.
function projectFrom([first, name]: string[]): string {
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
  return factory ? dirname(factory) : projectOf(start);
}

// The factory starting again on the Kobble an update installed, in this
// same window: this one lets go of its port and its products, the new one
// starts them again, and this one waits for it and ends with it.
async function restartFactory(resume: string[]): Promise<void> {
  await started?.stop();
  const again = spawn(
    process.execPath,
    [
      ...process.execArgv,
      ...process.argv.slice(1).filter((arg) => arg !== "--no-open"),
      "--no-open",
    ],
    { stdio: "inherit", env: { ...process.env, [RESUME]: resume.join(",") } },
  );
  again.on("exit", (code) => process.exit(code ?? 0));
}

function openInBrowser(url: string): void {
  const command = OPENER[process.platform] ?? "xdg-open";
  spawn(command, [url], { stdio: "ignore", detached: true }).unref();
}
