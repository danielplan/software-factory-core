// The tools an agent step has besides its files, commands and app: `note`
// (the card's one page), `ask`, `done` (end the step with one word),
// `wait_for`, `app_log`, `test_database` and `set_up_test_data`. Served over
// MCP for one session, on this computer only. Only the word and, for `ask`,
// the question are needed: nothing is refused for what its text says or lacks.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type Mcp, whereOf } from "@software-factory/core";
import { z } from "zod";

import { localMcp } from "../../../local-mcp.ts";
import { toolAnswer } from "../../../mcp.ts";
import { type Told, VERDICTS } from "../../../page-view.ts";
import { Refused } from "../../../refused.ts";
import { appLog } from "./app-lines.ts";
import { ASK_KINDS, readQuestion } from "./ask.ts";
import type { Database } from "./database-kind.ts";
import { writeTryWith } from "./page-file.ts";
import { type LineReport, noting, reporting } from "./page-tools.ts";
import type { Ask } from "./protocol.ts";
import { toldOf } from "./told.ts";
import { databases, type Docker, TestDatabases } from "./test-database.ts";
import { settingUp, type TestProject } from "./test-project.ts";
import {
  LONGEST_PAUSE_S,
  LONGEST_S,
  QUIET_S,
  waitFor,
  type Watched,
} from "./wait-for.ts";

// The word each step ends with.
export const WORDS = {
  build: ["ready", "nothing to do"],
  try: VERDICTS,
  // Run the checks: only the lines still open on a card (open-lines-run.ts).
  open: VERDICTS,
} as const;
export type StepKind = keyof typeof WORDS;
export type Word = (typeof WORDS)[StepKind][number];

// Kobble's own problem, in general words, for its public board.
export type KobbleWords = { title: string; what: string; expected: string };

export type Ended =
  | { word: Word; sentence?: string; told?: Told; left?: string }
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
  // Run the checks: keeps what was seen of a line; answers what to tell it.
  report?: (seen: LineReport) => string;
  copy: string;
  card: number;
  // The card's activity, for what a tool turned down.
  onActivity?: (line: string) => void;
  // Whether a product here makes a situation for Try it (`tryIt`): only
  // then may `done` say which.
  situations?: boolean;
  // Which database the project uses, for `test_database`; none: no such tool.
  databaseOf?: (product?: string) => Database | { problem: string };
  // The test project it sets up, for `set_up_test_data`; none: no such tool.
  testProjects?: TestProject[];
  // What starts them; Docker on this computer unless a test says else.
  docker?: Docker;
} & Watched;

const END = "End your turn now: say nothing more.";
const ASKED =
  "You asked a person: that question stands, and the step waits for the answer. End your turn now: say nothing more.";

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

const WAIT_ABOUT = [
  "Tell me when this is done: `words` appear on the open page or `gone` words leave it, a `card` reaches a `column`, or an `address` on this computer answers.",
  "Comes back as soon as it happens, when it goes wrong, or after `seconds`, and says what is there now.",
  `A wait for \`words\` or \`gone\` also comes back early when all is quiet: the page and the apps' lines have not changed for ${String(QUIET_S)} s.`,
  "A `card` is one of the team's board. For a card of a demo you made beside your copy, give the demo project's folder as `demo`: without it only the team's board is known.",
  "Name the words of the good end; never made-up words to pass time.",
  "Calls sent together with a wait run after it: send with it only what needs its result.",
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
        demo: optional(
          "With `card`, for a demo's card: the demo project's folder.",
        ),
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

// What the person reads when the card needs them.
const forPerson = (): Record<string, ReturnType<typeof optional>> => ({
  to_decide: optional(
    "With `needs you`: how it stands, in at most eight plain words, such as “Works, but one part is slower than planned”.",
  ),
  what_they_get: optional(
    "With `needs you`: one short sentence saying what is different for the person who uses it.",
  ),
  advice: optional(
    "With `needs you`: what you would do and why, in one or two short sentences. Say so when you are not sure.",
  ),
  to_change: optional(
    "With `needs you`, when something failed: what Bolt should change, in one sentence the person can send as it is.",
  ),
});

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
  const person = step === "build" ? {} : forPerson();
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
        const oneLine = (one: unknown) => said(one).replace(/\s+/g, " ").trim();
        const sentence = oneLine(args.to_decide);
        const told = toldOf({
          gets: oneLine(args.what_they_get),
          advice: oneLine(args.advice),
          change: oneLine(args.to_change),
        });
        const left = oneLine(args.still_to_do);
        const answer = end({
          word: args.word as Word,
          ...(left && args.word === "ready" ? { left } : {}),
          ...(sentence && args.word === "needs you" ? { sentence } : {}),
          ...(told && args.word === "needs you" ? { told } : {}),
        });
        if (tryWith.open || tryWith.setUp) writeTryWith(copy, card, tryWith);
        return answer;
      }),
  );
}

export type { LineReport };

export async function startStepTools(session: StepSession): Promise<StepTools> {
  let ended: Ended | null = null;
  const end = (one: Ended) => {
    // A question is final: a later word must not replace it (issue #1570).
    if (ended?.word === "ask" && one.word !== "ask") {
      session.onActivity?.(
        `\`done\` turned down (${one.word}): the builder's question stands`,
      );
      throw new Refused(ASKED);
    }
    ended = one;
    return END;
  };
  const given = new TestDatabases({
    copy: session.copy,
    ...(session.docker ? { docker: session.docker } : {}),
  });
  const server = await localMcp("factory", () => {
    const tools = new McpServer({ name: "factory", version: "1.0.0" });
    if (session.step !== "open") noting(tools, session);
    else reporting(tools, session);
    asking(tools, end);
    waiting(tools, {
      ...session,
      about: { ...whereOf(session.copy), card: session.card },
    });
    reading(tools, session);
    ending(tools, session, end);
    databases(tools, session, given);
    settingUp(tools, session);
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
