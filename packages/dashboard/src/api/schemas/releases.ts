// What the Releases page reads (GET /api/releases): the coming release and
// the past ones, or why there are none (no repository connected).

import { z } from "zod";

import type { ReleasesView as Served } from "../../../../server/src/extensions/releases/routes.ts";

const cardTypeSchema = z.enum(["bug", "feature", "improvement"]);

// One change of a release's notes.
export const releaseChangeSchema = z.object({
  kind: z.enum(["New", "Changed", "Fixed"]),
  title: z.string(),
  text: z.string(),
});

const changesSchema = z.array(releaseChangeSchema);

// A release's notes by language: English always.
const notesSchema = z.object({
  en: changesSchema,
  it: changesSchema.optional(),
  de: changesSchema.optional(),
});

const mergedSchema = z.object({
  number: z.number(),
  title: z.string(),
  url: z.string(),
  type: cardTypeSchema.nullable(),
});

const pastSchema = z.object({
  number: z.string(),
  date: z.string(),
  url: z.string(),
  why: z.string().nullable(),
  notes: z.object({
    en: z.string().optional(),
    it: z.string().optional(),
    de: z.string().optional(),
  }),
});

const runSchema = z.object({
  id: z.number(),
  name: z.string(),
  state: z.enum(["running", "done", "failed"]),
  url: z.string(),
  said: z.string().nullable(),
  again: z.boolean(),
});

export const releasesViewSchema = z.discriminatedUnion("connected", [
  z.object({ connected: z.literal(false), problem: z.string() }),
  z.object({
    connected: z.literal(true),
    repository: z.string(),
    last: z.string().nullable(),
    coming: z.object({
      merged: z.array(mergedSchema),
      next: z.string().nullable(),
      suggested: z.string().nullable(),
      chosen: z.boolean(),
      why: z.string().nullable(),
      declared: z.string().nullable(),
      raises: z.boolean(),
      notes: notesSchema.nullable(),
      written: z.boolean(),
      packing: z.boolean(),
      seen: z.string(),
    }),
    past: z.array(pastSchema),
    runs: z.array(runSchema),
    raising: z.string().nullable(),
    hook: z.boolean(),
    after: z
      .object({
        number: z.string(),
        state: z.enum(["running", "done", "failed"]),
        said: z.string().nullable(),
      })
      .nullable(),
  }),
]) satisfies z.ZodType<Served>;

export type ReleasesView = z.infer<typeof releasesViewSchema>;
export type ReleaseChange = z.infer<typeof releaseChangeSchema>;
