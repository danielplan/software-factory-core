// What the Signals page reads: the new signals with the sync and the
// tests going on (GET /api/kobble/signals), and the signals already
// handled (GET /api/kobble/handled). A signal row is also read on the
// Personas pages (personas.ts).

import { z } from "zod";

import { TEST_STATUSES } from "../../../../core/src/kobble/persona-tests.ts";
import { interviewSchema } from "../../../../core/src/kobble/interview.ts";
import { kobbleSignalSchema } from "../../../../core/src/kobble/schemas.ts";
import { sortGroupSchema } from "../../../../core/src/kobble/sort-schemas.ts";
import type { TestNow as ServedNow } from "../../../../server/src/plugs/tests.ts";
import type { FixPlan as ServedPlan } from "../../../../server/src/extensions/signals/fix-plan.ts";
import type { SortingView as ServedSorting } from "../../../../server/src/extensions/signals/sorter.ts";
import type { SyncView as ServedSync } from "../../../../server/src/extensions/signals/sync.ts";
import type {
  handledView,
  SignalsView as Served,
} from "../../../../server/src/extensions/signals/views.ts";
import { faceSchema } from "./faces.ts";

// A signal with the name and face of its persona, and the column of the
// work it was already fixed in.
export const signalRowSchema = z.object({
  ...kobbleSignalSchema.shape,
  personaName: z.string().nullable(),
  personaFace: faceSchema.nullable(),
  workColumn: z.string().nullable().optional(),
});

// Whether the live app is set up, when it was read and when it reads next.
const syncViewSchema = z.object({
  connected: z.boolean(),
  address: z.string().nullable(),
  last: z.string().nullable(),
  next: z.string().nullable(),
  problem: z.string().nullable(),
}) satisfies z.ZodType<ServedSync>;

// A persona in a test now (or waiting), and the moment they are at.
// Offered by Testing; kept here because the Signals page reads it too.
export const testNowSchema = z.object({
  id: z.string(),
  persona: z.string(),
  name: z.string(),
  face: faceSchema,
  status: z.enum(TEST_STATUSES),
  doing: z.string().nullable(),
}) satisfies z.ZodType<ServedNow>;

// What Sieve made of the new signals: its things, whether it is going
// through them now, the things Bolt is planning, what was done with the
// others, and how many new signals it has not gone through yet.
const sortingViewSchema = z.object({
  sorting: z.boolean(),
  at: z.string().nullable(),
  groups: z.array(sortGroupSchema),
  planning: z.array(z.string()),
  // Missing from a factory that is not restarted yet.
  working: z
    .array(z.object({ id: z.string(), did: z.enum(["handoff", "dismiss"]) }))
    .default([]),
  done: z.array(
    z.object({
      did: z.enum(["card", "added", "moved", "exploration", "dismissed"]),
      id: z.string().nullable(),
      title: z.string(),
      // Missing from a factory that is not restarted yet.
      column: z.string().nullable().default(null),
    }),
  ),
  unsorted: z.array(z.string()),
  problem: z.string().nullable(),
}) satisfies z.ZodType<ServedSorting>;

// An interview being brought in or read, without what was said (it stays
// on this computer), and what it is doing now ("Transcribing").
const interviewViewSchema = z.object({
  ...interviewSchema.omit({ text: true, signals: true }).shape,
  signals: z.number(),
  doing: z.string().nullable(),
}) satisfies z.ZodType<Served["interviews"][number]>;

export const signalsViewSchema = z.object({
  interviews: z.array(interviewViewSchema),
  signals: z.array(signalRowSchema),
  counts: z.object({ new: z.number() }),
  sync: syncViewSchema,
  tests: z.array(testNowSchema),
  sorting: sortingViewSchema,
}) satisfies z.ZodType<Served>;

export const handledSchema = z.object({
  signals: z.array(signalRowSchema),
}) satisfies z.ZodType<ReturnType<typeof handledView>>;

export type SignalsView = z.infer<typeof signalsViewSchema>;
export type TestNow = z.infer<typeof testNowSchema>;
export type SignalRow = z.infer<typeof signalRowSchema>;
export type InterviewView = z.infer<typeof interviewViewSchema>;
export type SyncView = z.infer<typeof syncViewSchema>;
export type SortingView = z.infer<typeof sortingViewSchema>;
export type SortGroup = SortingView["groups"][number];
export type SortDone = SortingView["done"][number];

// What the builder would do before Fix makes the card (POST
// /api/kobble/signals/fix-plan).
const fixPlanSchema = z.object({
  title: z.string(),
  happens: z.string(),
  cause: z.string(),
  change: z.array(z.string()),
  check: z.string(),
}) satisfies z.ZodType<ServedPlan>;

export const fixPlanAnswerSchema = z.object({ plan: fixPlanSchema });
export type FixPlan = z.infer<typeof fixPlanSchema>;
