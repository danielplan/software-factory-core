// What the Retrospectives page reads (GET /api/kobble/retrospectives): what
// the look back found, whether it is looking now, and whether the
// factory's findings go to Kobble by themselves.

import { z } from "zod";

import type { RetrospectivesView as Served } from "../../../../server/src/extensions/retrospectives/retrospectives.ts";

const placeSchema = z.enum(["factory", "app", "unsure"]);

export const findingSchema = z.object({
  id: z.string(),
  key: z.string(),
  card: z.number().nullable(),
  title: z.string(),
  what: z.string(),
  evidence: z.string(),
  where: placeSchema,
  why: z.string(),
  at: z.string(),
  last: z.string(),
  times: z.number(),
  status: z.enum(["new", "sent", "dismissed"]),
  sent: z
    .object({
      to: z.enum(["kobble", "signals"]),
      ref: z.string(),
      url: z.string().nullable(),
    })
    .nullable(),
});

export const retrospectivesViewSchema = z.object({
  looking: z.boolean(),
  lastLook: z.string().nullable(),
  problem: z.string().nullable(),
  sendToKobble: z.boolean(),
  waiting: z.number(),
  signals: z.boolean(),
  findings: z.array(findingSchema),
}) satisfies z.ZodType<Served>;

export type RetrospectivesView = z.infer<typeof retrospectivesViewSchema>;
export type Finding = z.infer<typeof findingSchema>;
