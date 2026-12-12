// What the Expert did to a thing on the board, for the label it carries
// there: the point it did it for, whether it added or changed the thing,
// what it did in a few words (its own, from the point), and whether the
// team kept it. The previous version for Undo is kept with the point
// (conversation.ts), not here.

import { z } from "zod";

const words = z.string().trim().min(1);

export const expertLabelSchema = z.strictObject({
  point: words,
  act: z.enum(["added", "changed"]),
  did: words.max(160),
  kept: z.boolean().optional(),
});
