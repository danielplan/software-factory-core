// What the page reads of a running card's line, which the stream sends on
// its own (the `activity` event): the card, its latest step and its last
// steps, oldest first.

import { z } from "zod";

import type { ActivityView as Served } from "../../../../server/src/api.ts";

export const activitySchema = z.object({
  number: z.number(),
  activity: z.string().nullable(),
  steps: z.array(z.string()),
}) satisfies z.ZodType<Served>;

export type Activity = z.infer<typeof activitySchema>;
