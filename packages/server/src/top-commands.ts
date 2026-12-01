// The commands that answer and end, before the factory's server is started:
// help, and the checks of a project's records and knowledge base. A word
// that is neither a command nor a folder is said plainly instead of being
// taken for a folder.

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

import { CORE_VERSION, findFactory } from "@software-factory/core";
import { allKits } from "@software-factory/kits";

import { appToken } from "./app-token.ts";
import { CARD_USAGE } from "./cards/command.ts";
import { PROTOTYPE_USAGE } from "./prototypes/command.ts";
import { checkKnowledge } from "./knowledge-check.ts";
import { checkRecordsHere } from "./check-command.ts";
import { rulesHere } from "./rules-command.ts";
import { checkFormatHere, verifyHere, verifyPushed } from "./verify-command.ts";

export const USAGE = `software-factory [folder] [--port <port>] [--no-open] [--local]
                                             start the project's factory and open it
                                             (your iPad on this network too, with its key; --local: only here)
software-factory [folder] --headless [--port <port>] [--extensions <id,id>]
                                             start it without its page, for another app that uses its API
                                             (only here; --extensions: only these run, Factory anyway)
software-factory --version                   the core's version
software-factory new <name>                  a folder for a new idea, set up there
software-factory check [folder]              the checks of Kobble's files (factory/kobble/)
software-factory check-docs                  the knowledge base's checks (docs/)
software-factory rules [product]             the rules of a product's kit: conventions, libraries, lessons
software-factory verify [file…] [--pushed]   each product's verify command (with files: the products they are in;
                                             --pushed: the ones a push changes, from git's pre-push input)
software-factory check-format [file…]        each product's format check (with files: the products they are in)
software-factory upgrade                     the project's factory, to this core's version
software-factory app-token [--new]           the token another program on this computer uses for the
                                             factory's API (--new: a new one; the old one stops working)
software-factory help                        this help
${CARD_USAGE}
${PROTOTYPE_USAGE}`;

type Out = (line: string) => void;

// The options the factory starts with (bin/command.ts reads them).
const START_OPTIONS = {
  port: { type: "string" },
  "no-open": { type: "boolean" },
  local: { type: "boolean" },
  headless: { type: "boolean" },
  extensions: { type: "string" },
} as const;

// The commands answered here, by their first word: the checks, and the rules.
const ANSWERED = new Map<
  string,
  (
    from: string,
    rest: string[],
    out: Out,
    args: string[],
  ) => number | Promise<number>
>([
  ["check-docs", (from, _rest, out) => checkDocsHere(from, out)],
  ["check", (from, rest, out) => checkRecordsHere(from, rest[0], out)],
  ["rules", (from, rest, out) => rulesHere(from, rest[0], allKits, out)],
  [
    "verify",
    (from, rest, out, args) =>
      args.includes("--pushed")
        ? verifyPushed(from, readInput(), allKits, out)
        : verifyHere(from, rest, allKits, out),
  ],
  ["check-format", (from, rest, out) => checkFormatHere(from, rest, out)],
  ["app-token", (from, _rest, out, args) => appTokenHere(from, args, out)],
]);

// Answers a command that ends here; its exit code, or null when the server
// should start (a folder, `new`, nothing).
export async function topCommand(
  args: string[],
  from = process.cwd(),
  out: Out = (line) => {
    process.stdout.write(`${line}\n`);
  },
): Promise<number | null> {
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    strict: false,
    options: START_OPTIONS,
  });
  const [first] = positionals;
  if (args.includes("--help") || args.includes("-h") || first === "help") {
    out(USAGE);
    return 0;
  }
  if (args.includes("--version") || first === "version") {
    out(CORE_VERSION);
    return 0;
  }
  const answer = first === undefined ? undefined : ANSWERED.get(first);
  if (answer) return answer(from, positionals.slice(1), out, args);
  // The commands answered elsewhere, with options of their own.
  if (first !== undefined && ["card", "prototype", "upgrade"].includes(first))
    return null;
  return startOrRefuse(first, Object.keys(values), from, out);
}

// Starting the factory (null), with only the options it knows, in nothing,
// a new folder or one that is there.
function startOrRefuse(
  first: string | undefined,
  options: string[],
  from: string,
  out: Out,
): number | null {
  const unknown = options.find((name) => !(name in START_OPTIONS));
  if (unknown !== undefined) {
    out(`There is no option “--${unknown}”.\n\n${USAGE}`);
    return 1;
  }
  if (first === undefined || first === "new") return null;
  if (existsSync(resolve(from, first))) return null;
  out(`There is no command or folder “${first}”.\n\n${USAGE}`);
  return 1;
}

// The checks of the project's knowledge base (its docs/).
async function checkDocsHere(from: string, out: Out): Promise<number> {
  const factory = findFactory(from);
  if (!factory) {
    out("There is no factory here: run it in a project.");
    return 1;
  }
  const { faults, hints } = await checkKnowledge(factory);
  for (const fault of faults) out(fault);
  for (const hint of hints) out(`Hint: ${hint}`);
  out(
    faults.length > 0
      ? `\n${String(faults.length)} problem(s) in the knowledge base.`
      : "The knowledge base holds: links, written paths, page types, decision records, no orphans.",
  );
  return faults.length > 0 ? 1 : 0;
}

// The factory's app token, for another program on this computer: kept, or
// made anew with --new (the old one then stops working).
function appTokenHere(from: string, args: string[], out: Out): number {
  const factory = findFactory(from);
  if (!factory) {
    out("There is no factory here: run it in a project.");
    return 1;
  }
  // Only the token, so a script can take it as it is.
  out(appToken(factory, args.includes("--new")));
  return 0;
}

// What the command was given on its standard input (git's lines for a hook);
// nothing when there is none.
function readInput(): string {
  try {
    return readFileSync(0, "utf8");
  } catch {
    return "";
  }
}
