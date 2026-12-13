// Doodle's `ask` tool: a quick question in the chat, answered with a tap
// (asks.ts). To check the team and Doodle are on the same page, or to ask
// the open question of a drawing on the board, where the spot is marked
// (decision 0068). And its
// `wrap_up` tool: where things stand once everything has settled, under
// its message, with what the team can do next.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ASK_ICONS } from "@software-factory/core";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import {
  ASK_LIMITS,
  type Asked,
  RESULT_LINES,
  WRAP_LIMITS,
  type Wrapped,
} from "./asks.ts";

export type AskTool = {
  ask: (asked: Asked) => string;
  result: (lines: string[]) => string;
  wrap: (wrapped: Wrapped) => string;
};

export function addAskTool(server: McpServer, on: AskTool): void {
  server.registerTool(
    "ask",
    {
      description: [
        `The question box under your message, answered with a tap, for three things only: checking you are on the same page, the open question of a drawing you put on the board, or, once the team says hand off with several prototypes and none chosen, which one to build.`,
        `Never a decision out of the blue.`,
        `kind confirm: what you understood, in one line in their words ("Staff mark it ready, the customer gets a text"), to confirm with "Yes, that's it" or change.`,
        `kind answers: which of two or three readings of their own words they meant ("pickup at the shop or at a locker?"), a fact only they know ("do you send texts today?"), or whether to go on ("look at the screens now?"); 2 or 3 short answers (a few words each, at most ${String(ASK_LIMITS.label)} letters, an icon for each from the list); one is picked, and their own words always count too.`,
        `Also the question behind a drawing's open spot (the board only names what is open; the question is asked here, nowhere else): draw first, then ask it here, one at a time, with 2 to 4 answers (several only when more than one can go in).`,
        `Which prototype to build: the prototypes (or variants) as answers and "None, from the plan", asked once, then agree the one picked or take them all off the board.`,
        `Every question is asked in one place only: a choice on the board is picked there, so never ask it here too.`,
        `Anything else whose answer ends up in the plan is not asked out of the blue: draw it on the board first with the spot marked open, or add a choice.`,
        `Never write answers to pick as text in your message.`,
        `The question shows above its answers: do not also write it in your message.`,
        `At most one per answer, asked last; often none is needed.`,
      ].join(" "),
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
        several: z
          .boolean()
          .optional()
          .describe(
            "answers: true only when more than one may be picked (what goes on a screen).",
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

export function addResultTool(server: McpServer, on: AskTool): void {
  server.registerTool(
    "show_result",
    {
      description: [
        "What you'll get, before a hand-off (decision 0075): the card the team sees in the chat with the expected result and the choices that would change it.",
        "Use it when the plan has lines that shape what the person sees or gets and are still only proposed (write_card with shapes true; at most three), before hand_off: the hand-off waits until the team pressed Looks right on it.",
        `result is ${String(RESULT_LINES.min)} to ${String(RESULT_LINES.max)} short lines, in the product's own words: what the person will see and be able to do when it is done (not the plan, not how it is built).`,
        "The picks under it are those lines of the plan, with your pick and why, shown for you; do not write them here.",
        "Refused when no line shapes the outcome: then say the result in your words and hand off.",
        "Once per hand-off, asked last; end your answer after it and wait.",
      ].join(" "),
      inputSchema: {
        result: z
          .array(z.string().min(1).max(RESULT_LINES.line))
          .describe("What the person will see and be able to do, per line."),
      },
    },
    (args) => toolAnswer(() => on.result(args.result)),
  );
}
