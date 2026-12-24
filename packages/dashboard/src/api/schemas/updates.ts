// What the updates part of the page reads: the folder following GitHub's
// main with the newer Kobble beside it (GET /api/updates), and what each
// Kobble release changed (GET /api/updates/whats-new?language=).

import { z } from "zod";

import type { UpdatesView as ServedUpdates } from "../../../../server/src/updates/served.ts";
import type { KobbleNotesView as ServedWhatsNew } from "../../../../server/src/updates/kobble-notes.ts";

import { releaseChangeSchema } from "./releases.ts";

const releaseSchema = z.object({
  newest: z.string().nullable(),
  // The pull request of its upgrade, which Kobble makes itself.
  pullRequest: z
    .object({
      number: z.number(),
      url: z.string(),
      state: z.enum(["OPEN", "MERGED", "CLOSED"]),
    })
    .nullable(),
  upgrading: z
    .enum(["copy", "install", "upgrade", "check", "push", "open"])
    .nullable(),
  // Why it stopped: in one line, with the full output behind it.
  problem: z
    .object({
      why: z.enum(["checks", "connection", "other"]),
      what: z.string(),
      full: z.string(),
    })
    .nullable(),
  // The changes merged since the release this factory runs.
  unreleased: z.number(),
});

export const updatesViewSchema = z.object({
  byItself: z.boolean(),
  looking: z.boolean(),
  updating: z.boolean(),
  waiting: z.object({ count: z.number(), titles: z.array(z.string()) }),
  blocked: z
    .object({ reason: z.string(), files: z.array(z.string()) })
    .nullable(),
  offline: z.boolean(),
  lastLookAt: z.string().nullable(),
  lastUpdate: z.object({ at: z.string(), count: z.number() }).nullable(),
  step: z.string().nullable(),
  release: releaseSchema,
}) satisfies z.ZodType<ServedUpdates>;

const whatsNewReleaseSchema = z.object({
  version: z.string(),
  date: z.string().nullable(),
  changes: z.array(releaseChangeSchema),
});

export const whatsNewViewSchema = z.object({
  current: z.string(),
  newest: z
    .object({
      version: z.string(),
      release: whatsNewReleaseSchema.nullable(),
    })
    .nullable(),
  offline: z.boolean(),
  checkedAt: z.string().nullable(),
  releases: z.array(whatsNewReleaseSchema),
  problem: z.boolean(),
}) satisfies z.ZodType<ServedWhatsNew>;

export type UpdatesView = z.infer<typeof updatesViewSchema>;
export type WhatsNewView = z.infer<typeof whatsNewViewSchema>;
