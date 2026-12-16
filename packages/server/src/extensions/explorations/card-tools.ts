// Doodle's `plan` tool: its notes for the builder and the Expert (card.ts),
// written while the team talks, a part of the plan at a time, with the
// estimate of the builder's time (and, when the team asks to split, the
// parts). The answer is the whole plan.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { PLAN_AREAS, type PlanArea } from "@software-factory/core";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import type { LineIn } from "./card.ts";
import type { HandOffPart } from "./parts.ts";

type Estimated = { low: number; high: number; like: number[] };

export type PlanInput = {
  area?: PlanArea;
  lines: LineIn[];
  remove: string[];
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
  area: z.enum(PLAN_AREAS).optional(),
  lines: z
    .array(
      z.object({
        id: z.string().optional().describe("A line to change (l-3)."),
        text: z.string().optional().describe("One short line."),
        decided: z
          .boolean()
          .optional()
          .describe("true when the team decided this line."),
        youDecide: z
          .boolean()
          .optional()
          .describe(
            'true only when the team said "you decide" about this line (their words as why). Never for a line you thought of.',
          ),
        why: z
          .string()
          .optional()
          .describe(
            "When the team left it to you: their words, as the reason.",
          ),
      }),
    )
    .optional(),
  remove: z.array(z.string()).optional(),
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

export function addPlanTool(server: McpServer, on: CardTools): void {
  server.registerTool(
    "plan",
    {
      description:
        'Your notes for the builder and the Expert, a part at a time (area): add lines (no id), change them (id) or remove them, in the same turn something is decided. decided is true when the team decided it. A line is yours only when the team said "you decide" about it (youDecide true, their words as why). Any other line you thought of is DOODLE\'S IDEA: it holds back the hand-off until the team has answered it (Yes, Change, or "you decide"). Never fill a hole yourself: ask it first. estimate: the builder\'s minutes, from the past builds like it, which this answer carries with the team\'s limit; null takes it off. parts only when the team asked to split. The answer is the whole plan.',
      inputSchema: PLAN_INPUT,
    },
    (args) =>
      toolAnswer(() =>
        on.plan({
          ...(args.area ? { area: args.area } : {}),
          lines: (args.lines ?? []).map(({ decided, youDecide, ...line }) => ({
            ...line,
            ...(decided === undefined ? {} : { agreed: decided }),
            ...(youDecide === undefined ? {} : { handedOver: youDecide }),
          })),
          remove: args.remove ?? [],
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
