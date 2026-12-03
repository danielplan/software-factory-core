// The kobold's tool for a concept card (concepts.ts): the first time an
// idea comes up the team may not know, a few lines on the board.

import { z } from "zod";

import type { BoardTool } from "./arrange-tools.ts";
import { FROM, fromOf } from "./from-input.ts";

export const CONCEPT_TOOL: BoardTool = {
  name: "explain_concept",
  description:
    "A concept card, the first time an idea comes up that the team may not know (a hash, an API key, a sign-in with Google, a webhook, two databases): its name, what it does in one or two plain sentences, with an everyday comparison when it helps, and what it means here, in their product and for the decision in front of them. Not how it works inside, never a lesson. Only once per concept: one already on this board or explained in another exploration is not explained again.",
  input: {
    title: z
      .string()
      .min(1)
      .max(40)
      .describe("The concept's name, as the team will hear it."),
    what: z
      .string()
      .min(1)
      .max(240)
      .describe(
        "What it does, in one or two plain sentences, with an everyday comparison when it helps.",
      ),
    here: z
      .string()
      .min(1)
      .max(240)
      .describe(
        "What it means here: in their product, and for the decision in front of them.",
      ),
    ...FROM,
  },
  act: (a) => ({
    act: "concept",
    title: String(a.title),
    what: String(a.what),
    here: String(a.here),
    ...fromOf(a),
  }),
};
