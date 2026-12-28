// The tools an agent step has besides its files, commands and app: `note`
// (the card's one page), `ask` (stop and ask a person), `done` (end the step
// with one word), `wait_for`, `app_log` (what the apps started for the step
// last wrote) and `test_database` (a throwaway database, where the project
// uses one). Served over MCP for one session, on this computer only. Only the
// word and, for `ask`, the question are needed: nothing is refused for what
// its text says or lacks.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Mcp } from "@software-factory/core";
import { z } from "zod";

import { localMcp } from "../../../local-mcp.ts";
import { toolAnswer } from "../../../mcp.ts";
import { VERDICTS } from "../../../page-view.ts";
import { Refused } from "../../../refused.ts";
import { appLog } from "./app-lines.ts";
import { ASK_KINDS, readQuestion } from "./ask.ts";
import type { Database } from "./database-kind.ts";
import { pageText, writeAgentPage, writeTryWith } from "./page-file.ts";
import type { Ask } from "./protocol.ts";
import { type Docker, TestDatabases } from "./test-database.ts";
import {
  LONGEST_PAUSE_S,
  LONGEST_S,
  waitFor,
  type Watched,
} from "./wait-for.ts";

// The word each step ends with.
export const WORDS = {
  build: ["ready", "nothing to do"],
  try: VERDICTS,
} as const;
export type StepKind = keyof typeof WORDS;
export type Word = (typeof WORDS)[StepKind][number];

// Kobble's own problem, in general words, for its public board.
export type KobbleWords = { title: string; what: string; expected: string };

export type Ended =
  | { word: Word; sentence?: string; left?: string }
  | { word: "ask"; ask: Ask; kobble?: KobbleWords };

export type StepTools = {
  mcp: Mcp;
  // How the session ended; none when it has not said.
  ended: () => Ended | null;
  // Whether it asked for a test database, and why it got none.
  database: () => { asked: boolean; problem: string | null };
  close: () => Promise<void>;
};

export type StepSession = {
  step: StepKind;
  copy: string;
  card: number;
  // Whether a product here makes a situation for Try it (`tryIt`): only
  // then may `done` say which.
  situations?: boolean;
  // Which database the project uses, for `test_database`; none: no such tool.
  databaseOf?: (product?: string) => Database | { problem: string };
  // What starts them; Docker on this computer unless a test says else.
  docker?: Docker;
} & Watched;

const END = "End your turn now: say nothing more.";

const optional = (what: string) => z.string().optional().describe(what);

const ASK_ABOUT = [
  "Stops and asks a person. Ask only when the answer changes what people get, or when only a person can allow it or do it (a key, a login).",
  "`question` is Markdown: the first paragraph is the question, the second says why in a sentence or two, the rest is behind Read more.",
  "A numbered list, if there is one, is the ready answers, each with one short line under it, your own pick first.",
  "`kind`: `decide`, `need` something, or `cant` finish.",
].join(" ");

const KOBBLE =
  "Only when it is Kobble's own fault (its steps, tools or pages), in general words with no company, product data, code or paths:";

function asking(tools: McpServer, end: (ended: Ended) => string): void {
  tools.registerTool(
    "ask",
    {
      description: ASK_ABOUT,
      inputSchema: {
        question: z.string(),
        kind: z.enum(ASK_KINDS),
        about_goal: z
          .boolean()
          .optional()
          .describe(
            "True when the question is what should be true (the goal), not how to build it.",
          ),
        kobble_title: optional(`${KOBBLE} a title.`),
        kobble_what: optional(`${KOBBLE} what it did.`),
        kobble_expected: optional(`${KOBBLE} what it should have done.`),
      },
    },
    (args) =>
      toolAnswer(() => {
        const read = readQuestion(args.question, args.kind);
        if (!read.question) throw new Refused("Say the question.");
        const title = args.kobble_title?.trim() ?? "";
        const what = args.kobble_what?.trim() ?? "";
        return end({
          word: "ask",
          ask: { ...read, ...(args.about_goal ? { goal: true as const } : {}) },
          ...(title && what
            ? {
                kobble: {
                  title,
                  what,
                  expected: args.kobble_expected?.trim() ?? "",
                },
              }
            : {}),
        });
      }),
  );
}

const quoted = (words: readonly string[]) =>
  words.map((one) => "`" + one + "`").join(", ");

function noting(tools: McpServer, { copy, card }: StepSession): void {
  tools.registerTool(
    "note",
    {
      description:
        "Writes the card's one page, in Markdown, replacing what it held: a heading, what is different, pictures (`![what it shows](issue-7-name.png)`, saved in the run's folder), and lines you tick (`- [x]`, `- [ ]`) with what is under them indented.",
      inputSchema: { page: z.string() },
    },
    (args) =>
      toolAnswer(() => {
        writeAgentPage(copy, card, args.page);
        return `Saved. The page is ${String(pageText(copy, card).length)} characters long.`;
      }),
  );
}

const WAIT_ABOUT = [
  "Tell me when this is done: `words` appear on the open page or `gone` words leave it, a `card` reaches a `column`, or an `address` on this computer answers.",
  "Comes back as soon as it happens, when it goes wrong, or after `seconds`, and says what is there now.",
  `With only \`seconds\` it pauses, at most ${String(LONGEST_PAUSE_S)} of them: for example to let an app reload after a change before you look again.`,
  "An `address` where nothing is running is given up after 1 minute.",
  "When a wait on a page or an address gives up, the last lines of the apps the factory started come with it.",
  "The page stays open. A command needs none of this: run it and wait.",
].join(" ");

const LOG_ABOUT =
  "The last lines written by the apps the factory started in this step, while they run or after they stopped: to tell a slow start from a crash, or to look into an error.";

function waiting(tools: McpServer, watched: Watched): void {
  tools.registerTool(
    "wait_for",
    {
      description: WAIT_ABOUT,
      inputSchema: {
        words: optional("Words that appear."),
        gone: optional("Words that go away."),
        address: optional("An address on this computer."),
        card: z.number().int().optional(),
        column: optional("To do, Building, Review or Done."),
        seconds: z.number().max(LONGEST_S).optional(),
      },
    },
    (args) =>
      toolAnswer(() =>
        waitFor(
          Object.fromEntries(
            Object.entries(args).filter(([, value]) => value !== undefined),
          ),
          watched,
        ),
      ),
  );
}

function reading(tools: McpServer, { apps }: Watched): void {
  tools.registerTool(
    "app_log",
    {
      description: LOG_ABOUT,
      inputSchema: {
        part: optional("One app's product id; left out, all of them."),
      },
    },
    (args) => toolAnswer(() => appLog(apps?.() ?? [], args.part)),
  );
}

// `done`, with one word; for Try it, also the sentence for the person when it
// needs one, and the situation its Try it button makes, when a product can
// make one.
function ending(
  tools: McpServer,
  { step, copy, card, situations }: StepSession,
  end: (ended: Ended) => string,
): void {
  const words = WORDS[step];
  const situation: Record<string, ReturnType<typeof optional>> = step ===
    "try" && situations
    ? {
        open: optional("The path of the page Try it opens."),
        set_up: optional(
          "The situation Try it makes, in the product's own words.",
        ),
      }
    : {};
  const person: Record<string, ReturnType<typeof optional>> = step === "try"
    ? {
        to_decide: optional(
          "With `needs you`: one sentence saying what the person should decide or look at.",
        ),
      }
    : {};
  const rest: Record<string, ReturnType<typeof optional>> = step === "build"
    ? {
        still_to_do: optional(
          "With `ready` while part of the card is not built: what, in a sentence. Give it every time it is so; the card then stays open.",
        ),
      }
    : {};
  tools.registerTool(
    "done",
    {
      description: `Ends the step, as your last act, with one word: ${quoted(words)}.`,
      inputSchema: {
        word: z.enum<readonly Word[]>(words),
        ...rest,
        ...person,
        ...situation,
      },
    },
    (args: Record<string, unknown>) =>
      toolAnswer(() => {
        const said = (one: unknown) => (typeof one === "string" ? one : "");
        const tryWith = { open: said(args.open), setUp: said(args.set_up) };
        if (tryWith.open || tryWith.setUp) writeTryWith(copy, card, tryWith);
        const sentence = said(args.to_decide).replace(/\s+/g, " ").trim();
        const left = said(args.still_to_do).replace(/\s+/g, " ").trim();
        return end({
          word: args.word as Word,
          ...(left && args.word === "ready" ? { left } : {}),
          ...(sentence && args.word === "needs you" ? { sentence } : {}),
        });
      }),
  );
}

const DATABASE_ABOUT = [
  "Starts a throwaway test database of the kind the project uses, for a check that needs one, and says how to reach it.",
  "Kobble removes it when your step ends. Never start or remove a database container yourself.",
  "When it cannot start one, test another way.",
].join(" ");

function databases(
  tools: McpServer,
  { databaseOf }: StepSession,
  given: TestDatabases,
): void {
  if (!databaseOf) return;
  tools.registerTool(
    "test_database",
    {
      description: DATABASE_ABOUT,
      inputSchema: {
        product: optional(
          "The product's id, when the project's products use different databases.",
        ),
      },
    },
    (args) =>
      toolAnswer(async () => {
        const got = await given.start(databaseOf(args.product));
        return "problem" in got
          ? `No test database could be started: ${got.problem}. Test another way, and say on the card's page what was checked without a database. Kobble adds the line that the database part was not tested.`
          : `A new, empty ${got.image} database answers at ${got.address}\nGive that address to the command that needs it, in the environment variable the project reads (such as DATABASE_URL). Kobble removes the database when your step ends.`;
      }),
  );
}

export async function startStepTools(session: StepSession): Promise<StepTools> {
  let ended: Ended | null = null;
  const end = (one: Ended) => {
    ended = one;
    return END;
  };
  const given = new TestDatabases({
    copy: session.copy,
    ...(session.docker ? { docker: session.docker } : {}),
  });
  const server = await localMcp("factory", () => {
    const tools = new McpServer({ name: "factory", version: "1.0.0" });
    noting(tools, session);
    asking(tools, end);
    waiting(tools, session);
    reading(tools, session);
    ending(tools, session, end);
    databases(tools, session, given);
    return tools;
  });
  return {
    mcp: server.mcp,
    ended: () => ended,
    database: () => given.outcome(),
    close: async () => {
      await server.close();
      await given.close();
    },
  };
}
