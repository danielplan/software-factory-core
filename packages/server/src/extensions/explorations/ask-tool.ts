// Doodle's `ask` tool: a quick question in the chat, answered with a tap
// (asks.ts). For what only moves the conversation along; what shapes the
// product and should stay in view is a choice on the board. And its
// `wrap_up` tool: where things stand once everything has settled, under
// its message, with what the team can do next.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ASK_ICONS } from "@software-factory/core";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { ASK_LIMITS, type Asked, WRAP_LIMITS, type Wrapped } from "./asks.ts";

export type AskTool = {
  ask: (asked: Asked) => string;
  wrap: (wrapped: Wrapped) => string;
};

export function addAskTool(server: McpServer, on: AskTool): void {
  server.registerTool(
    "ask",
    {
      description: `A quick question in the chat, answered with a tap under your message, for what only moves the conversation along: "is this right as written?", one detail ("15 or 30 minutes?"), or which of a few short readings they meant. kind answers: the question and ${String(ASK_LIMITS.chips.min)} to ${String(ASK_LIMITS.chips.max)} short answers (a few words each, at most ${String(ASK_LIMITS.label)} letters, an optional short line under each, and an icon for each from the list); one is picked, unless several (only when the question asks for more than one). The person can always answer in their own words instead. kind confirm: a statement to confirm with "Yes, that's it" or change. Never write answers to pick as text in your message, and never make a choice on the board for these: choices are for decisions about the product. The question shows above its answers: do not also write it in your message. One per answer, asked last; then end your answer and wait.`,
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
      },
    },
    (args) => toolAnswer(() => on.ask(args)),
  );
}

export function addWrapTool(server: McpServer, on: AskTool): void {
  server.registerTool(
    "wrap_up",
    {
      description: `Where things stand, once everything has settled: Tinker is done, the Expert has looked, and nothing is waiting for an answer. Use it once then, not after every step. Your message says in one line that the prototype has what was agreed and how many things are still open; open lists them (at most ${String(WRAP_LIMITS.open)}, a few words each): the plan's lines still only proposed, and anything the Expert raised that is not decided. next is one line on what they can do now (look at it on the phone, send it to be built, or tell you what to change). The page shows Send it to be built, Show on my phone and Check the plan under it.`,
      inputSchema: {
        open: z
          .array(z.string().min(1).max(WRAP_LIMITS.line))
          .max(WRAP_LIMITS.open)
          .describe("what is still open, a few words each"),
        next: z
          .string()
          .max(200)
          .optional()
          .describe("one line: what they can do now"),
      },
    },
    (args) => toolAnswer(() => on.wrap(args)),
  );
}
