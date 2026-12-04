// The explorer's tools for the goal behind an exploration: it asks about
// the goal before it reads, draws or offers choices, keeps it on the Goal
// card in the person's own words (open until they agree), and says so when
// a request does not serve it (a push-back, logged for the study; the team
// decides).

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";

export type GoalTools = {
  setGoal: (change: {
    text?: string;
    agreed?: boolean;
    asked?: string;
  }) => string;
  pushBack: (pushed: { asked: string; better: string }) => string;
};

export function addGoalTools(server: McpServer, on: GoalTools): void {
  server.registerTool(
    "set_goal",
    {
      description:
        "Keep the goal on the Goal card beside the problem: what should be better, for whom, and how they would notice. `asked`: the one short question you are asking about it now (the card shows it as open). `text`: the goal in the person's own words, once they said it; never your guess. `agreed`: true only once the person said it is right. New words without agreed are open again. Call it when you ask, when they answer, and when the goal sharpens or changes direction.",
      inputSchema: {
        asked: z
          .string()
          .optional()
          .describe("The question you ask about the goal now, in plain words."),
        text: z
          .string()
          .optional()
          .describe("The goal, in the person's own words, one sentence."),
        agreed: z
          .boolean()
          .optional()
          .describe("True once the person said this is the goal."),
      },
    },
    (args) => toolAnswer(() => on.setGoal(args)),
  );
  server.registerTool(
    "push_back",
    {
      description:
        "Note that you are telling the team a request does not serve the agreed goal, and what might serve it better. Say it briefly in your answer; the team decides, and you go on with what they choose. It changes nothing on the board.",
      inputSchema: {
        asked: z.string().min(1).describe("What the team asked for, short."),
        better: z
          .string()
          .min(1)
          .describe("What might serve the goal better, short."),
      },
    },
    (args) => toolAnswer(() => on.pushBack(args)),
  );
}
