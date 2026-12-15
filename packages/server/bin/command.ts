// The software-factory command itself (see software-factory.ts, which
// starts it): the commands that answer and end, or the project's factory
// on this computer.

import { WarmClaude } from "@software-factory/core";
import { allKits } from "@software-factory/kits";

import { cardCommand } from "../src/cards/command.ts";
import { kobbleCommand } from "../src/owner/command.ts";
import { prototypeCommand } from "../src/prototypes/command.ts";
import { topCommand } from "../src/top-commands.ts";
import { upgradeCommand } from "../src/upgrade/command.ts";
import { addOnModules, KOBBLE_MODULES } from "../src/app/modules.ts";
import { isWorker, supervise } from "../src/supervisor.ts";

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

// What is left is the factory itself. The process started in the window is
// a supervisor: it starts the factory as a worker, and starts the next
// worker when an update restarts it, so one process stays however many
// updates run.
if (isWorker()) await import("./run-factory.ts");
else
  supervise({
    program: process.execPath,
    args: [...process.execArgv, ...process.argv.slice(1)],
    next: [
      ...process.execArgv,
      ...process.argv.slice(1).filter((arg) => arg !== "--no-open"),
      "--no-open",
    ],
  });
