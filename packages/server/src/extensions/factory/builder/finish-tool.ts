// The `finish` tool every agent step ends with, served over MCP (the standard
// way to give an agent new actions) for one session, on this computer only.
// A call with fields missing is refused and says which, so the agent corrects
// itself in the same session. The last whole finish is what the session said.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Mcp } from "@software-factory/core";
import { z } from "zod";

import { localMcp } from "../../../local-mcp.ts";
import { toolAnswer } from "../../../mcp.ts";
import { CHECK_FIELDS } from "./check-result.ts";
import { type Ending, ENDINGS, resultLines } from "./endings.ts";
import { checkFinish, type Session, type StepEnd } from "./finish.ts";
import { PICTURE } from "./pictures.ts";

export type FinishTool = {
  mcp: Mcp;
  // The finish the session made, none when it made none.
  taken: () => StepEnd | null;
  close: () => Promise<void>;
};

const field = (what: string) => z.string().optional().describe(what);

const KOBBLE = [
  "When a factory_problem is Kobble's own (the factory's steps, pages, tools or guides did something wrong), not the project's or this computer's (a missing program, a failed install, access), also give kobble_title, kobble_what and kobble_expected.",
  "They go to Kobble's public board, so write only what Kobble did and what was expected, in general words, with no names of the company, its products, customers or people, no product data, keys, code or paths.",
];

const descriptionOf = (ending: Ending) =>
  [
    "How you end your step: call it once, as your last act. It is refused until the fields its result needs are all there.",
    ...resultLines(ending),
    ...(ending === "main" ? [] : KOBBLE),
  ].join("\n");

const QUESTION = {
  question: field("needs_you: one question, in plain words."),
  why: field(
    "needs_you: why you cannot decide it. gave_up: why you could not go on.",
  ),
  answers: z
    .array(z.object({ answer: z.string(), means: z.string() }))
    .optional()
    .describe("needs_you: the possible answers."),
  suggested: field("needs_you: the letter of the answer you suggest."),
  finished: field("needs_you: what is already finished."),
  about_goal: z
    .boolean()
    .optional()
    .describe(
      "needs_you: true when the question is what should be true (the goal), not how to build it: it is then explored with the team. Make the suggested answer the goal you propose, in words that could stand on the card.",
    ),
};

const PROBLEM = {
  failed: field("factory_problem: what failed."),
  tried: field("factory_problem: what you tried."),
  instead: field("factory_problem: what you did instead."),
  kobble_title: field(
    "factory_problem, Kobble's own only: a public title, in general words.",
  ),
  kobble_what: field(
    "factory_problem, Kobble's own only: what Kobble did, in general words.",
  ),
  kobble_expected: field(
    "factory_problem, Kobble's own only: what it should have done.",
  ),
};

const BUILD = {
  already_done: z.boolean().optional(),
  not_proven: z
    .array(z.string())
    .optional()
    .describe(
      "done: only what touches a promise of the card and you did not prove, each with why.",
    ),
  pictures: z
    .array(PICTURE)
    .optional()
    .describe(
      "done: every picture of what changed on screen, also from earlier sessions; on a card that has a pull request already, only this round's. None when there is nothing to see.",
    ),
  next: field("continue: the next concrete step."),
};

// The fields of the results the ending offers, no others.
function fieldsOf(ending: Ending): z.ZodRawShape {
  const offered: readonly string[] = ENDINGS[ending];
  return {
    result: z.enum(ENDINGS[ending]),
    description: field("done, already_fixed: what was done or seen."),
    ...(offered.includes("back")
      ? { changes: field("back: the change list.") }
      : {}),
    ...(offered.includes("gave_up")
      ? {
          ...QUESTION,
          ...PROBLEM,
          done: field("continue, gave_up: what is done."),
          missing: field("gave_up: what is missing."),
        }
      : {}),
    ...(ending === "build" ? BUILD : {}),
    ...(ending === "check" ? CHECK_FIELDS : {}),
  };
}

export async function startFinish(session: Session): Promise<FinishTool> {
  let taken: StepEnd | null = null;
  const server = await localMcp("finish", () => {
    const tools = new McpServer({ name: "finish", version: "1.0.0" });
    tools.registerTool(
      "finish",
      {
        description: descriptionOf(session.ending),
        inputSchema: fieldsOf(session.ending),
      },
      (args) =>
        toolAnswer(() => {
          taken = checkFinish(args, session);
          return "Finished. End your turn now: say nothing more.";
        }),
    );
    return tools;
  });
  return {
    mcp: server.mcp,
    taken: () => taken,
    close: server.close,
  };
}
