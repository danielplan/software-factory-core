// Doodle's `ask` tool: the question under its message (asks.ts), of three
// kinds: answers (a question with two or three short taps, which a table or
// the ways on the board may show too), sketch (answered only in a sketch),
// and ready (what
// the team will get, with Hand off and Change something).

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ASK_ICONS } from "@software-factory/core";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { ASK_LIMITS, type Asked, READY_LINES } from "./asks.ts";

export type AskTool = {
  ask: (asked: Asked) => string;
};

export function addAskTool(server: McpServer, on: AskTool): void {
  server.registerTool(
    "ask",
    {
      description: [
        "Ask the team, once: the one question, last in your answer. Just a tap: kind answers. Anything more (a slider, an order, sorting, trying it out): kind sketch.",
        `answers: ${String(ASK_LIMITS.chips.min)} or ${String(ASK_LIMITS.chips.max)} short taps in the chat; their own words always count.`,
        "When a table or the ways on the board show it, name them in shows (the taps are then theirs): a tap there or in the chat answers it.",
        "sketch: shows names your interactive drawing; no box in the chat, the board moves to it.",
        `ready: when nothing open matters for the product, ${String(READY_LINES.min)} to ${String(READY_LINES.max)} lines of what they'll get, in the product's words.`,
        "Only the lines: the journeys, needs and settled points stay in the plan, not on the card.",
        "Check every line against the latest decisions in the chat and on the board first; fix a line that contradicts one.",
        "It shows Hand off and Change something.",
        "Only after your readiness check passes. Refused while a question is open.",
      ].join(" "),
      inputSchema: {
        kind: z.enum(["answers", "sketch", "ready"]),
        shows: z
          .array(z.string())
          .optional()
          .describe("answers: the table or the ways; sketch: the drawing."),
        recommended: z
          .string()
          .optional()
          .describe("answers: the label you recommend."),
        question: z
          .string()
          .optional()
          .describe("answers and sketch: short, plain."),
        about: z
          .string()
          .max(30)
          .optional()
          .describe("answers: two or three words (Who it's for)."),
        several: z
          .boolean()
          .optional()
          .describe("answers: true when more than one may be picked."),
        chips: z
          .array(
            z.object({
              label: z.string().min(1),
              line: z.string().optional(),
              icon: z.enum(ASK_ICONS).optional(),
            }),
          )
          .optional()
          .describe("answers: the taps, short enough to read at a glance."),
        lines: z
          .array(z.string().min(1))
          .optional()
          .describe("ready: what they'll get."),
      },
    },
    (args) => toolAnswer(() => on.ask(args)),
  );
}
