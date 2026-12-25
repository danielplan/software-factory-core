// Doodle's `write_plan` tool: the plan (plan-text.ts), written while the team
// talks, a passage at a time, with the estimate of the builder's time (and,
// when the team asks to split, the parts). The answer is the whole plan.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import type { HandOffPart } from "./parts.ts";
import { type Change, PLAN_PART_KEYS } from "./plan-text.ts";

type Estimated = { low: number; high: number; like: number[] };

// The exploration's own name: a title's worth, and the idea in one line.
export type Named = { title?: string; idea?: string };

export type PlanInput = {
  change?: Change;
  named?: Named;
  // The person said to change what they wrote.
  theyAsked?: boolean;
  // Undefined leaves the estimate as it is; null takes it off.
  estimate?: Estimated | null;
  parts?: HandOffPart[];
};

export type CardTools = {
  plan: (input: PlanInput) => Promise<string>;
};

const estimate = z.object({
  low: z.number().int().positive().describe("The fewest minutes."),
  high: z.number().int().positive().describe("The most minutes."),
  like: z
    .array(z.number().int().positive())
    .max(3)
    .optional()
    .describe("The past cards most like it, by number."),
});

const PLAN_INPUT = {
  title: z.string().optional().describe("The exploration's name, a few words."),
  idea: z
    .string()
    .optional()
    .describe("The idea in the person's own words, one short line."),
  text: z
    .string()
    .optional()
    .describe(
      "The words, in Markdown. A picture of a card: ![caption](card:card-3).",
    ),
  part: z
    .enum(PLAN_PART_KEYS)
    .optional()
    .describe(
      "Where new words go: does (What it does), see (What people see) or behind (What happens behind the scenes).",
    ),
  find: z
    .string()
    .optional()
    .describe(
      "A passage of the plan that `text` replaces (empty takes it out).",
    ),
  theyAsked: z
    .boolean()
    .optional()
    .describe("true only when a person said to change what they wrote."),
  estimate: estimate.nullable().optional(),
  parts: z
    .array(
      z.object({
        title: z.string().min(1),
        spec: z.string().min(1).describe("What this part builds."),
        estimate,
      }),
    )
    .max(5)
    .optional(),
} as const;

function namedIn({ title, idea }: { title?: string; idea?: string }) {
  if (!title && !idea) return {};
  return { named: { ...(title ? { title } : {}), ...(idea ? { idea } : {}) } };
}

export function addPlanTool(server: McpServer, on: CardTools): void {
  server.registerTool(
    "write_plan",
    {
      description: [
        "The plan: one text in three parts, written while you talk, as soon as something is settled.",
        "Whole sentences; the last part ends with the same once more, exact, for Bolt, under <details><summary>The same, exact, for Bolt</summary>.",
        "estimate: the builder's minutes, from the past builds like it, which this answer carries; null takes it off.",
        "parts only when the team asked to split. The answer is the whole plan.",
      ].join(" "),
      inputSchema: PLAN_INPUT,
    },
    (args) =>
      toolAnswer(() =>
        on.plan({
          ...namedIn(args),
          ...(args.text === undefined && args.find === undefined
            ? {}
            : {
                change: {
                  text: args.text ?? "",
                  ...(args.part ? { part: args.part } : {}),
                  ...(args.find ? { find: args.find } : {}),
                },
              }),
          ...(args.theyAsked ? { theyAsked: true } : {}),
          ...(args.estimate === undefined
            ? {}
            : {
                estimate: args.estimate
                  ? { ...args.estimate, like: args.estimate.like ?? [] }
                  : null,
              }),
          ...(args.parts
            ? {
                parts: args.parts.map((part) => ({
                  ...part,
                  estimate: {
                    ...part.estimate,
                    like: part.estimate.like ?? [],
                  },
                })),
              }
            : {}),
        }),
      ),
  );
}
