// Doodle's `ask` tool: a quick question in the chat, answered with a tap
// (asks.ts). For what only moves the conversation along; what shapes the
// product and should stay in view is a choice on the board.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ASK_ICONS } from "@software-factory/core";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { ASK_LIMITS, type Asked } from "./asks.ts";

export type AskTool = { ask: (asked: Asked) => string };

export function addAskTool(server: McpServer, on: AskTool): void {
  server.registerTool(
    "ask",
    {
      description: `A quick question in the chat, answered with a tap under your message, for what only moves the conversation along: a goal question, one detail ("15 or 30 minutes?"), or which of a few short readings they meant. kind answers: the question and ${String(ASK_LIMITS.chips.min)} to ${String(ASK_LIMITS.chips.max)} short answers (a few words each, at most ${String(ASK_LIMITS.label)} letters, an optional short line under each, and an icon for each from the list); one is picked, unless several (only when the question asks for more than one). The person can always answer in their own words instead. kind confirm: a statement to confirm with "Yes, that's it" or change (never the goal: their answer to a goal question agrees it with set_goal, no confirm). Never write answers to pick as text in your message, and never make a choice on the board for these: choices are for decisions about the product. One per answer, asked last; then end your answer and wait.`,
      inputSchema: {
        kind: z.enum(["answers", "confirm"]),
        question: z
          .string()
          .optional()
          .describe("answers: the question, short, in plain words."),
        about: z
          .string()
          .max(30)
          .optional()
          .describe(
            "answers: what it is about in two or three words (Who it's for); their pick is sent as “about: answer”.",
          ),
        chips: z
          .array(
            z.object({
              label: z.string().min(1).max(ASK_LIMITS.label),
              line: z.string().max(ASK_LIMITS.line).optional(),
              icon: z
                .enum(ASK_ICONS)
                .optional()
                .describe(
                  "the small picture beside it: give one for every answer.",
                ),
            }),
          )
          .optional()
          .describe("answers: the answers to tap."),
        several: z
          .boolean()
          .optional()
          .describe("answers: true only when more than one may be picked."),
        statement: z
          .string()
          .optional()
          .describe("confirm: what they confirm, as you wrote it."),
        goal: z
          .boolean()
          .optional()
          .describe("confirm: true when it is the goal on the Goal card."),
      },
    },
    (args) => toolAnswer(() => on.ask(args)),
  );
}
