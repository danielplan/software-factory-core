// The goal behind an exploration (its record's `goal`).

import { z } from "zod";

// What the person wants to be better, in their own words: for whom, and
// how they would notice. Doodle asks about it before it reads, draws or
// offers choices, and keeps it on the Goal card beside the problem; it is
// open until the person agreed to it (or wrote it themselves). `text` is
// empty while only asked; `asked` is the question about it still open.
export const goalSchema = z.strictObject({
  text: z.string(),
  agreed: z.boolean(),
  asked: z.string().optional(),
});

export type Goal = z.infer<typeof goalSchema>;
