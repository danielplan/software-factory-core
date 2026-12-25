// What the builder is doing on a card in Building, as the server sends it
// (the same on every computer that reads the board).

import { z } from "zod";

import type { BuildSign as Served } from "../../../../server/src/build-sign-view.ts";

// Why a card pauses (server: builder/protocol.ts).
export const pauseReasonSchema = z.enum([
  "usage-limit",
  "github-slow",
  "github-limit",
  "claude-unreachable",
  "disk-full",
  "folder-busy",
  "try-again",
  "tool-missing",
]);

export const buildSignSchema = z.object({
  state: z.enum(["building", "asks", "paused", "held", "stuck", "no-sign"]),
  step: z.string().nullable(),
  session: z.object({ n: z.number(), of: z.number() }).nullable(),
  until: z.string().nullable(),
  reason: pauseReasonSchema.nullable(),
  here: z.boolean(),
  computer: z.string().nullable(),
  account: z.string().nullable(),
  since: z.string().nullable(),
  last: z.string().nullable(),
}) satisfies z.ZodType<Served>;

export const startedOnSchema = buildSignSchema.pick({
  here: true,
  computer: true,
  account: true,
});

export type BuildSign = z.infer<typeof buildSignSchema>;
