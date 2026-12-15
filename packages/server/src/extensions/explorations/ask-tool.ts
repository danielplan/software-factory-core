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

// The journeys drawn on a ready card: each with its steps and what they need.
const journeysInput = z
  .array(
    z.object({
      name: z.string().min(1),
      steps: z.array(
        z.object({ step: z.string().min(1), needs: z.string().optional() }),
      ),
    }),
  )
  .optional()
  .describe(
    "ready: the journeys you walked, each step with what it needs (shown as a drawing).",
  );

export function addAskTool(server: McpServer, on: AskTool): void {
  server.registerTool(
    "ask",
    {
      description: [
        "The question box under your message: one per answer, asked last.",
        `answers: one question with ${String(ASK_LIMITS.chips.min)} or ${String(ASK_LIMITS.chips.max)} short taps; their own words always count.`,
        "Never what a choice on the board decides.",
        `ready: when nothing open matters for the product, ${String(READY_LINES.min)} to ${String(READY_LINES.max)} lines of what they'll get, in the product's words.`,
        "With the journeys you walked and what was settled, drawn for them.",
        "It shows Hand off and Change something.",
        "Only after your readiness check passes. Refused while a choice is open.",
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
        journeys: journeysInput,
        settled: z
          .array(z.string().min(1))
          .optional()
          .describe(
            "ready: what was settled along the way, one short point each.",
          ),
      },
    },
    (args) => toolAnswer(() => on.ask(args)),
  );
}
