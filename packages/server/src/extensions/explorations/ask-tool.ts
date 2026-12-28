// Doodle's `ask` tool: the question under its message (asks.ts), of three
// kinds: answers (a question with two or three short taps, which a table or
// the ways on the board may show too), sketch (answered only in a sketch),
// and ready (what
// the team will get, with Hand off and Change something).

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ASK_ICONS } from "@software-factory/core";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { ASK_LIMITS, type Asked, READY_LINES } from "./ask-of.ts";

export type AskTool = {
  ask: (asked: Asked) => string | Promise<string>;
};

const ASKED = {
  kind: z.enum(["answers", "sketch", "ready", "answered"]),
  shows: z
    .array(z.string())
    .optional()
    .describe("answers: the table or the ways; sketch: the drawing."),
  recommended: z
    .string()
    .optional()
    .describe("answers: the label you recommend."),
  question: z.string().optional().describe("answers and sketch: short, plain."),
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
    .describe(
      "answers: the taps, each a name; a short line only when the name isn't enough.",
    ),
  lines: z
    .array(z.string().min(1))
    .optional()
    .describe("ready: what they'll get."),
  finding: z
    .string()
    .optional()
    .describe(
      "answers: the Expert's finding (F-1); its box says what it noticed, so the question is short and in its words.",
    ),
  settled: z
    .array(z.object({ finding: z.string(), how: z.string() }))
    .optional()
    .describe("ready: findings you fixed, and how; the rest goes to Bolt."),
};

export function addAskTool(server: McpServer, on: AskTool): void {
  server.registerTool(
    "ask",
    {
      description: [
        "A question to tap under your message, one at a time; it stays open while you talk. Just a tap: kind answers. Anything more (a slider, an order, sorting, trying it out): kind sketch.",
        "answered: their words answered your open question and you ask nothing new.",
        `answers: ${String(ASK_LIMITS.chips.min)} or ${String(ASK_LIMITS.chips.max)} short taps in the chat; their own words always count.`,
        "When a table or the ways on the board show it, name them in shows (the taps are then theirs): a tap there or in the chat answers it.",
        "sketch: shows names your interactive drawing; no box in the chat, the board moves to it.",
        `ready: when nothing open matters for the product, ${String(READY_LINES.min)} to ${String(READY_LINES.max)} lines of what they'll get, in the product's words.`,
        "Only the lines: the journeys, needs and settled points stay in the plan, not on the card.",
        "Check every line against the latest decisions in the chat and on the board first; fix a line that contradicts one.",
        "It shows Hand off and Change something.",
        "The first time, the Expert reads the plan first and may give you findings instead.",
        "Only after you have walked through it as them. Refused while a question is open.",
      ].join(" "),
      inputSchema: ASKED,
    },
    (args) => toolAnswer(() => on.ask(args)),
  );
}
