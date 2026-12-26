// What the settings and a card read of looking back (GET
// /api/kobble/looking-back?card=): whether what is Kobble's own goes to its
// makers, and what was found while the card was built.

import { z } from "zod";

import type { LookingBackView } from "../../../../server/src/extensions/factory/looking-back/looking-back.ts";

export const lookingBackSchema = z.object({
  sendToKobble: z.boolean(),
  findings: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      what: z.string(),
      sent: z
        .object({
          to: z.enum(["kobble", "signals"]),
          ref: z.string(),
          url: z.string().nullable(),
        })
        .nullable(),
    }),
  ),
}) satisfies z.ZodType<LookingBackView>;
