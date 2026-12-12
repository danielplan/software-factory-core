// software-factory card …: the board's cards for the coding agents (and the
// owner) in the project, so planning happens where the code is: pick a card,
// move it to planning, plan it with the owner (prototypes on its branch),
// and once the owner agrees, write the plan into the card and move it to
// ready, where the factory's builder takes it, on whichever computer runs it.
// The commands themselves are in verbs.ts.

import { dirname } from "node:path";
import { parseArgs, type ParseArgsOptionsConfig } from "node:util";

import { type Claude, CORE_VERSION, findFactory } from "@software-factory/core";

import { codeHostFor } from "../code-host.ts";
import { MISUSED, readOptions } from "../command-line.ts";
import { type ExtensionModule, slotFillers } from "../plugs/extension.ts";
import { Refused } from "../refused.ts";
import type { Cards } from "./cards.ts";
import { cardsFor } from "./cards-for.ts";
import {
  CARD_NUMBERS,
  CARD_USAGE,
  isCardNumber,
  type Options,
  type Verb,
  VERBS,
} from "./verbs.ts";

export { CARD_USAGE } from "./verbs.ts";

type Out = (line: string) => void;

// All the card commands' options, to tell the command's name from the
// option values around it.
const EVERY_OPTION: ParseArgsOptionsConfig = Object.assign(
  {},
  ...Object.values(VERBS).map((verb) => verb?.options),
) as ParseArgsOptionsConfig;

// Runs one card command; its exit code. --help and --version (-h, -v) work
// with every one; any other option only with the command it belongs to.
export async function cardCommand(
  args: string[],
  // The extension modules: where work is tracked (the `tasks` slot) and
  // where the code lives (the `code` slot, who is signed in there).
  modules: ExtensionModule[],
  from = process.cwd(),
  out: Out = (line) => {
    process.stdout.write(`${line}\n`);
  },
  // Reads a plan agreed for what the owner still has to decide (the card
  // command in a terminal has the computer's Claude Code); none: no check.
  claude: Claude | null = null,
): Promise<number> {
  if (args.includes("--version") || args.includes("-v")) {
    out(CORE_VERSION);
    return 0;
  }
  const read = readCard(args);
  if ("problem" in read) {
    out(read.problem);
    return MISUSED;
  }
  if (!read.command) {
    out(CARD_USAGE);
    return 0;
  }
  try {
    const { cards, project, signedIn } = cardsHere(from, modules);
    await read.command.run(read.rest, read.values, {
      cards,
      project,
      signedIn,
      claude,
      out,
    });
    return 0;
  } catch (error) {
    out(problemOf(error));
    return 1;
  }
}

type Read =
  // The command asked for, with its words and options; none for the help.
  | { command: Verb | null; rest: string[]; values: Options }
  // What is wrong, with how the command is used.
  | { problem: string };

// The card command asked for: `software-factory card` alone, `card help`
// and --help (-h) ask for the help.
function readCard(args: string[]): Read {
  const [verb] = parseArgs({
    args,
    allowPositionals: true,
    strict: false,
    options: EVERY_OPTION,
  }).positionals;
  if (args.includes("--help") || args.includes("-h"))
    return { command: null, rest: [], values: {} };
  if (verb === undefined || verb === "help") {
    const read = readOptions(args, {}, "software-factory card");
    return "problem" in read
      ? { problem: `${read.problem}\n\n${CARD_USAGE}` }
      : { command: null, rest: [], values: {} };
  }
  const command = VERBS[verb];
  if (!command)
    return { problem: `There is no card command “${verb}”.\n\n${CARD_USAGE}` };
  const misused = (problem: string) => ({
    problem: `${problem}\n\n${command.usage}\n\nAll the card commands: software-factory card help`,
  });
  const read = readOptions(
    args,
    command.options,
    `software-factory card ${verb}`,
  );
  if ("problem" in read) return misused(read.problem);
  const values = read.values as Options;
  const wrong = CARD_NUMBERS.find(
    (name) => values[name] !== undefined && !isCardNumber(values[name]),
  );
  if (wrong)
    return misused(
      `The option “--${wrong}” takes a card's number: --${wrong} 7.`,
    );
  return { command, rest: read.positionals.slice(1), values };
}

// The cards of the board the factory here is connected to, and who is
// signed in to its code host.
function cardsHere(
  from: string,
  modules: ExtensionModule[],
): {
  cards: Cards;
  project: string;
  signedIn: () => Promise<string | null>;
} {
  const root = findFactory(from);
  if (!root)
    throw new Refused("There is no factory here: run it in a project.");
  const slots = slotFillers(modules);
  const found = cardsFor(root, slots.tasks);
  if ("problem" in found) throw new Refused(found.problem);
  const host = codeHostFor(
    root,
    modules.map((module) => module.extension),
    slots.code,
    found.repository,
  );
  const signedIn = () =>
    "problem" in host || !host.signedIn
      ? Promise.resolve(null)
      : host.signedIn();
  return { cards: found.cards, project: dirname(root), signedIn };
}

// What went wrong, in a line: what the factory refused, or anything else
// that failed (never a crash).
function problemOf(error: unknown): string {
  if (error instanceof Refused || error instanceof TypeError)
    return error.message;
  const message = error instanceof Error ? error.message : String(error);
  return `Something went wrong: ${message}`;
}
