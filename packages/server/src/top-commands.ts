// The commands that answer and end, before the factory's server is started:
// help, and the checks of a project's records and knowledge base. A word
// that is neither a command nor a folder is said plainly instead of being
// taken for a folder.

import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs, type ParseArgsOptionsConfig } from "node:util";

import {
  CORE_VERSION,
  findFactory,
  knowledgeBaseOf,
} from "@software-factory/core";
import { allKits } from "@software-factory/kits";
import {
  writeDecisionList,
  writeOverviews,
} from "@software-factory/knowledge-base";

import { changedPagesHere } from "./pages-named.ts";
import { appToken, OWNER_TOKEN_FILE } from "./app-token.ts";
import { CARD_USAGE } from "./cards/command.ts";
import { KOBBLE_USAGE } from "./owner/command.ts";
import { PROTOTYPE_USAGE } from "./prototypes/command.ts";
import { MISUSED, portOf, portProblem, readOptions } from "./command-line.ts";
import { checkKnowledge } from "./knowledge-check.ts";
import { checkRecordsHere } from "./check-command.ts";
import { LOG_COMMAND } from "./log/command.ts";
import { toWindow } from "./log/window.ts";
import { rulesHere } from "./rules-command.ts";
import { SERVER_USAGE, serverCommand } from "./server-service/command.ts";
import { DOCS_BY_TOPIC } from "./docs-by-topic/command.ts";
import { checkSizeHere } from "./size-check.ts";
import { VERIFY_USAGE, verifyAnswer } from "./verify-answer.ts";
import { checkFormatHere } from "./verify-command.ts";

// What the factory starts with (bin/command.ts reads them again).
const START_OPTIONS = {
  port: { type: "string" },
  "no-open": { type: "boolean" },
  local: { type: "boolean" },
  headless: { type: "boolean" },
  extensions: { type: "string" },
} as const;

type Out = (line: string) => void;
type Values = Record<string, string | boolean | undefined>;

// A command: its lines in the help, the options it knows and, for one that
// answers here, how it answers (none: the factory starts, or another file
// answers it).
type Command = {
  usage: string;
  options: ParseArgsOptionsConfig;
  answer?: (
    from: string,
    rest: string[],
    out: Out,
    values: Values,
  ) => number | Promise<number>;
};

// Starting the project's factory: in a folder, or with nothing.
const START: Command = {
  usage: `software-factory [folder] [--port <port>] [--no-open] [--local]
                                             start the project's factory and open it
                                             (your iPad on this network too, with its key; --local: only here)
software-factory [folder] --headless [--port <port>] [--extensions <id,id>]
                                             start it without its page, for another app that uses its API
                                             (only here; --extensions: only these run, Factory anyway)`,
  options: START_OPTIONS,
};

// The commands, by their first word, in the order the help lists them.
const COMMANDS = new Map<string, Command>([
  [
    "version",
    {
      usage: `software-factory --version, -v              the core's version`,
      options: {},
      answer: (_from, _rest, out) => version(out),
    },
  ],
  [
    "new",
    {
      usage: `software-factory new <name>                  a folder for a new idea, set up there`,
      options: START_OPTIONS,
    },
  ],
  [
    "check",
    {
      usage: `software-factory check [folder]              the checks of Kobble's files (factory/kobble/)`,
      options: {},
      answer: (from, rest, out) => checkRecordsHere(from, rest[0], out),
    },
  ],
  [
    "check-docs",
    {
      usage: `software-factory check-docs [--write]        the knowledge base's checks (docs/);
                                             --write: the list of decisions written again first
software-factory check-docs --changed        the pages that name what your branch changed`,
      options: { write: { type: "boolean" }, changed: { type: "boolean" } },
      answer: (from, _rest, out, values) =>
        values.changed === true
          ? Promise.resolve(changedPagesHere(from, out))
          : checkDocsHere(from, values.write === true, out),
    },
  ],
  ["docs-by-topic", DOCS_BY_TOPIC],
  [
    "rules",
    {
      usage: `software-factory rules [product]             the rules of a product's kit: conventions, libraries, lessons`,
      options: {},
      answer: (from, rest, out) => rulesHere(from, rest[0], allKits, out),
    },
  ],
  [
    "verify",
    {
      usage: VERIFY_USAGE,
      options: {
        pushed: { type: "boolean" },
        near: { type: "boolean" },
        long: { type: "boolean" },
      },
      answer: verifyAnswer,
    },
  ],
  [
    "check-format",
    {
      usage: `software-factory check-format [file…]        each product's format check (with files: the products they are in)`,
      options: {},
      answer: (from, rest, out) => checkFormatHere(from, rest, out),
    },
  ],
  [
    "check-size",
    {
      usage: `software-factory check-size [file…]          files stay small: code lines, line length, page words`,
      options: {},
      answer: (from, rest, out) => checkSizeHere(from, rest, out),
    },
  ],
  ["log", LOG_COMMAND],
  [
    "upgrade",
    {
      usage: `software-factory upgrade                     the project's factory, to this core's version`,
      options: {},
    },
  ],
  [
    "app-token",
    {
      usage: `software-factory app-token [--new]           the token another program on this computer uses for the
                                             factory's API (--new: a new one; the old one stops working)`,
      options: { new: { type: "boolean" } },
      answer: (from, _rest, out, values) =>
        appTokenHere(from, values.new === true, out),
    },
  ],
  [
    "owner-token",
    {
      usage: `software-factory owner-token [--new]         the token the owner's own assistant on this computer uses to
                                             press the page's buttons for them (--new: a new one)`,
      options: { new: { type: "boolean" } },
      answer: (from, _rest, out, values) =>
        appTokenHere(from, values.new === true, out, OWNER_TOKEN_FILE),
    },
  ],
  [
    "server",
    {
      usage: SERVER_USAGE,
      options: { port: { type: "string" } },
      answer: (from, rest, out, values) =>
        serverCommand(
          from,
          rest,
          typeof values.port === "string" ? values.port : undefined,
          out,
        ),
    },
  ],
  [
    "help",
    {
      usage: `software-factory help, --help, -h            this help`,
      options: {},
      answer: (_from, _rest, out) => help(out),
    },
  ],
]);

// The commands another file answers, with options of their own.
const ANSWERED_ELSEWHERE = ["card", "prototype", "kobble"];

export const USAGE = [
  START.usage,
  ...[...COMMANDS.values()].map((command) => command.usage),
  CARD_USAGE,
  PROTOTYPE_USAGE,
  KOBBLE_USAGE,
].join("\n");

// Answers a command that ends here; its exit code, or null when the server
// should start (a folder, `new`, nothing) or another file answers it
// (`card`, `prototype`, `upgrade`). A command given wrongly ends with
// MISUSED (2), saying what is wrong and how the command is used.
export async function topCommand(
  args: string[],
  from = process.cwd(),
  out: Out = toWindow,
): Promise<number | null> {
  const [first] = parseArgs({
    args,
    allowPositionals: true,
    strict: false,
    options: START_OPTIONS,
  }).positionals;
  if (first === undefined)
    return given(START, "software-factory", args, from, out);
  if (ANSWERED_ELSEWHERE.includes(first)) return null;
  const named = COMMANDS.get(first);
  // The command's own words: without its name.
  if (named)
    return given(
      named,
      `software-factory ${first}`,
      args.toSpliced(args.indexOf(first), 1),
      from,
      out,
    );
  if (existsSync(resolve(from, first)))
    return given(START, "software-factory", args, from, out);
  out(`There is no command or folder “${first}”.\n\n${USAGE}`);
  return MISUSED;
}

// A command with the words it was given: answered, or null for the server
// (or another file) to go on; MISUSED for an option it does not know.
async function given(
  command: Command,
  name: string,
  args: string[],
  from: string,
  out: Out,
): Promise<number | null> {
  if (args.includes("--help") || args.includes("-h")) return help(out);
  if (args.includes("--version") || args.includes("-v")) return version(out);
  const misused = (problem: string) => {
    out(
      `${problem}\n\n${command.usage}\n\nAll the commands: software-factory help`,
    );
    return MISUSED;
  };
  const read = readOptions(args, command.options, name);
  if ("problem" in read) return misused(read.problem);
  const wrong = valueProblem(read.values);
  if (wrong !== null) return misused(wrong);
  if (!command.answer) return null;
  return command.answer(from, read.positionals, out, read.values);
}

// What is wrong with an option's value, in a line: a port that is not one
// (the server would fail on it); none when nothing is.
function valueProblem(values: Values): string | null {
  const port = values.port;
  return typeof port === "string" && portOf(port) === null
    ? portProblem("--port")
    : null;
}

function help(out: Out): number {
  out(USAGE);
  return 0;
}

function version(out: Out): number {
  out(CORE_VERSION);
  return 0;
}

// The checks of the project's knowledge base (its docs/).
async function checkDocsHere(
  from: string,
  write: boolean,
  out: Out,
): Promise<number> {
  const factory = findFactory(from);
  if (!factory) {
    out("There is no factory here: run it in a project.");
    return 1;
  }
  if (write && writeDecisions(factory))
    out("Wrote the list of decisions: docs/decisions/index.md.");
  if (write && writeOverviews(knowledgeBaseOf(factory)))
    out("Wrote the overviews: the lists written from the pages.");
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

// The list of decisions written from the records; whether it changed.
function writeDecisions(factory: string): boolean {
  const folder = join(knowledgeBaseOf(factory), "decisions");
  return existsSync(folder) && writeDecisionList(folder);
}

// The factory's app token (another program on this computer) or owner
// token (the owner's own assistant): kept, or made anew with --new (the old
// one then stops working).
function appTokenHere(
  from: string,
  renew: boolean,
  out: Out,
  kept?: string,
): number {
  const factory = findFactory(from);
  if (!factory) {
    out("There is no factory here: run it in a project.");
    return 1;
  }
  // Only the token, so a script can take it as it is.
  out(appToken(factory, renew, kept));
  return 0;
}
