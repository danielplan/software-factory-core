// The builder's `finish` tool, served over MCP (the standard way to give
// Claude new actions) for one session, on this computer only. The builder
// ends by calling it; a call with fields missing is refused and says which,
// so it corrects itself. The last whole finish is what the session said.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Mcp } from "@software-factory/core";
import { z } from "zod";

import { localMcp } from "../../../local-mcp.ts";
import { toolAnswer } from "../../../mcp.ts";
import { ANSWERS, checkFinish } from "./finish.ts";
import { type Finish, FINISH_RESULTS } from "./finish-mark.ts";

export type FinishTool = {
  mcp: Mcp;
  // The finish the session made, none when it made none.
  taken: () => Finish | null;
  close: () => Promise<void>;
};

const field = (what: string) => z.string().optional().describe(what);

const DESCRIPTION = [
  "How you end the build: call it once, as your last act, instead of a STATUS line. It is refused until the fields its result needs are all there.",
  "done: the whole scope is built and checked; description is the pull request's description (about the whole card); already_done: true when nothing needed changing.",
  "continue: part of the scope is built and nothing is wrong (a session ran long): done, next.",
  `needs_you: only the owner can decide: question, why you cannot decide it, ${String(ANSWERS.min)} to ${String(ANSWERS.max)} answers each with what it means in practice, suggested (the letter A, B, … of the one you recommend), finished.`,
  "factory_problem: something in the factory or this computer failed (not the card's own work): failed, tried, instead (what you did instead). A missing way to check is never a stop: take the next-best way and say so in the description.",
  "When the problem is Kobble's own (the factory's steps, pages, tools or guides did something wrong), not the project's or this computer's (a missing program, a failed install, access), also give kobble_title, kobble_what and kobble_expected.",
  "They go to Kobble's public board, so write only what Kobble did and what was expected, in general words, with no names of the company, its products, customers or people, no product data, keys, code or paths.",
  "gave_up: you really cannot go on: done, missing, why.",
].join(" ");

export async function startFinish(): Promise<FinishTool> {
  let taken: Finish | null = null;
  const server = await localMcp("finish", () => {
    const tools = new McpServer({ name: "finish", version: "1.0.0" });
    tools.registerTool(
      "finish",
      {
        description: DESCRIPTION,
        inputSchema: {
          result: z.enum(FINISH_RESULTS),
          description: field("done: the pull request's description."),
          already_done: z.boolean().optional(),
          done: field("continue, gave_up: what is done."),
          next: field("continue: the next concrete step."),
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
          missing: field("gave_up: what is missing."),
        },
      },
      (args) =>
        toolAnswer(() => {
          taken = checkFinish(args);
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
