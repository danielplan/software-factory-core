// What the support bar reads (GET /api/kobble/support): Sprocket's
// conversation, what it is doing now, where it took the person last, and
// the exploration it brought into its window.

import { z } from "zod";

import type { SupportView as Served } from "../../../../server/src/kobble/support.ts";

const messageSchema = z.object({
  from: z.enum(["kobold", "you"]),
  text: z.string(),
  pictures: z.array(z.string()).optional(),
  // The person's words, while the kobold has not taken them in.
  waiting: z.literal(true).optional(),
});

export const supportViewSchema = z.object({
  messages: z.array(messageSchema),
  writing: z.string().nullable(),
  activity: z.string().nullable(),
  problem: z.string().nullable(),
  went: z.object({ to: z.string(), n: z.number() }).nullable(),
  joined: z.object({ exploration: z.string(), n: z.number() }).nullable(),
}) satisfies z.ZodType<Served>;

export type SupportView = z.infer<typeof supportViewSchema>;
