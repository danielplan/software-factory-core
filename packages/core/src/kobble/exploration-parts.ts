// Parts of an exploration's record (schemas.ts): where it stands, and a
// question about a card's goal, which the card waits on until it is agreed.

import { z } from "zod";

export const goalQuestionSchema = z.strictObject({
  card: z.number().int().positive(),
  ask: z.string().min(1),
  found: z.string(),
  suggested: z.string(),
});

// later: agreed and its spec written, but the builder would need longer
// than the team wants to wait for now; it is sent to the builder when the
// team says so (Build now), or explored further.
export const EXPLORATION_STATUSES = [
  "waiting",
  "exploring",
  "later",
  "handed-off",
  "dropped",
] as const;
