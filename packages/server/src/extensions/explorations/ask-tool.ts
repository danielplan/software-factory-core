// Doodle's `ask` tool: the question box under its message (asks.ts), of two
// kinds: answers (a question with two or three short taps) and ready (what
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
        "The question box under your message: one per answer, asked last.",
        `answers: one question with ${String(ASK_LIMITS.chips.min)} or ${String(ASK_LIMITS.chips.max)} short taps; their own words always count.`,
        "Never what a choice on the board decides.",
        `ready: when nothing open matters for the product, ${String(READY_LINES.min)} to ${String(READY_LINES.max)} lines of what they'll get, in the product's words; it shows Hand off and Change something. Refused while a choice is open.`,
      ].join(" "),
      inputSchema: {
        kind: z.enum(["answers", "ready"]),
        question: z.string().optional().describe("answers: short, plain."),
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
              label: z.string().min(1).max(ASK_LIMITS.label),
              line: z.string().max(ASK_LIMITS.line).optional(),
              icon: z.enum(ASK_ICONS).optional(),
            }),
          )
          .optional()
          .describe(
            `answers: the taps, each at most ${String(ASK_LIMITS.label)} letters.`,
          ),
        lines: z
          .array(z.string().min(1).max(READY_LINES.line))
          .optional()
          .describe("ready: what they'll get."),
      },
    },
    (args) => toolAnswer(() => on.ask(args)),
  );
}
