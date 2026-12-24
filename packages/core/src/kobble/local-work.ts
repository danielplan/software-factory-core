// The work of a factory that keeps everything on this computer (the
// "This computer" add-on): its cards, in place of a GitHub board, and its
// merge requests, in place of pull requests. One file each in the records
// store (cards/12.json, requests/3.json), kept out of git like the signals:
// they belong to this computer's board, not to the code.

import { z } from "zod";

const number = z.number().int().positive();
const time = z.iso.datetime({ offset: true });

// The stages a local card is in: the factory's own, as its columns.
export const LOCAL_STAGES = [
  "backlog",
  "todo",
  "doing",
  "review",
  "done",
] as const;

const saidSchema = z.strictObject({
  author: z.string(),
  body: z.string(),
  at: time,
});

export const localCardSchema = z.strictObject({
  id: z.string().regex(/^\d+$/, "a card's id is its number"),
  number,
  title: z.string().trim().min(1),
  body: z.string(),
  stage: z.enum(LOCAL_STAGES),
  labels: z.array(z.string()),
  // Closed: done, or not wanted any more (not planned), or replaced.
  closed: z.boolean(),
  // Taken off the board (deleted there); the file stays, so its number is
  // never given again.
  onBoard: z.boolean(),
  // The cards it waits for (depends on).
  waitsFor: z.array(number),
  comments: z.array(saidSchema),
  at: time,
  // Its place in the board's order, once cards were put in order; without
  // one, its number (a new card comes last).
  order: z.number().optional(),
});

export const localRequestSchema = z.strictObject({
  id: z.string().regex(/^\d+$/, "a request's id is its number"),
  number,
  branch: z.string().min(1),
  base: z.string().min(1),
  title: z.string(),
  body: z.string(),
  draft: z.boolean(),
  state: z.enum(["OPEN", "MERGED", "CLOSED"]),
  comments: z.array(saidSchema),
  at: time,
  // The merge commit on the base branch, once merged.
  merge: z.string().optional(),
  // The commit that took the merge back, once reverted.
  revert: z.string().optional(),
});

export type LocalCard = z.infer<typeof localCardSchema>;
export type LocalRequest = z.infer<typeof localRequestSchema>;
