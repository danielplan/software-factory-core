// What the setup's team tiles read (GET /api/setup/team): how many cards are
// built at once, and whether the usage log is on; and whether the line about
// the usage log is due (GET /api/setup/usage-notice).

import { z } from "zod";

import type {
  TeamChoices as Served,
  UsageNotice,
} from "../../../../server/src/coach/setup-team.ts";

export const teamChoicesSchema = z.object({
  cards: z.number(),
  usage: z.boolean(),
}) satisfies z.ZodType<Served>;

export type TeamChoices = z.infer<typeof teamChoicesSchema>;

export const usageNoticeSchema = z.object({
  show: z.boolean(),
}) satisfies z.ZodType<UsageNotice>;
