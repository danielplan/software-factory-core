import { z } from "zod";

import { cutOffSchema } from "@/api/schemas/factory";

export const reasonSchema = z.enum([
  "owner-decision",
  "environment",
  "proof",
  "proof-tooling",
  "check-failed",
  "transient",
  "exhausted",
  "interrupted",
  "owner-paused",
  "failed",
  "unknown",
]);

const stepSchema = z.object({
  step: z.string(),
  at: z.string(),
  ended: z.string().optional(),
  outcome: z.enum(["now", "passed", "failed", "stopped"]),
  note: z.string().nullable(),
  reason: reasonSchema.nullable(),
  // What still ran when the step ended, and was stopped.
  stopped: z
    .object({
      programs: z.array(z.string()),
      session: z.boolean(),
      changes: z.boolean(),
      last: z.string().nullable().optional(),
      before: z.array(z.string()).optional(),
    })
    .optional(),
  parts: z
    .array(
      z.object({
        what: z.enum([
          "agent",
          "command",
          "push",
          "github",
          "merge-turn",
          "products",
          "claude",
        ]),
        name: z.string().optional(),
        at: z.string(),
        ended: z.string().optional(),
      }),
    )
    .optional(),
});

export const proceededSchema = z.enum([
  "owner-answer",
  "retry-requested",
  "pause-ended",
  "capability-recovered",
  "automatic-retry",
]);

export const historySchema = z.object({
  project: z.string().nullable(),
  count: z.number(),
  reasons: z.array(
    z.object({ reason: reasonSchema, runs: z.number(), cards: z.number() }),
  ),
  runs: z.array(
    z.object({
      id: z.string(),
      card: z.number(),
      started: z.string(),
      ended: z.string().nullable(),
      cutOff: cutOffSchema.nullable().optional(),
      worker: z.string().nullable(),
      merge: z.boolean(),
      agentsNoted: z.boolean().optional(),
      retryOf: z.string().nullable(),
      resumedBy: z
        .enum(["owner-answer", "retry-requested", "automatic"])
        .nullable(),
      responded: z
        .object({
          at: z.string(),
          kind: z.enum(["owner-answer", "retry-requested"]),
        })
        .nullable(),
      attempt: z.number(),
      waitedFor: reasonSchema.nullable(),
      proceededBy: proceededSchema.nullable(),
      steps: z.array(stepSchema),
      recovered: z.array(z.string()),
    }),
  ),
});

export type HistoryRun = z.infer<typeof historySchema>["runs"][number];
export type HistorySummary = z.infer<typeof historySchema>["reasons"][number];
