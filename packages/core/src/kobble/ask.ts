import { z } from "zod";

import { expertNoteSchema } from "./expert-findings.ts";

// A quick question of Doodle's under its message, answered in the chat
// with a tap: a few short answers to pick from (`answers`: one, or several
// when `several`; the person's own words always count too), or a statement
// to confirm (`confirm`). Once answered it folds to what was picked, or to
// "in own words" when the person wrote something else instead; it is never
// answered twice. How long an answer or its line is has no limit: the page
// wraps it, and one too long to read must never make the page unreadable.
// The small pictures an answer may have, one plain word each; the chat
// draws its icon beside the answer.
export const ASK_ICONS = [
  "time",
  "date",
  "money",
  "person",
  "people",
  "place",
  "alert",
  "done",
  "list",
  "overview",
  "chart",
  "bell",
  "phone",
  "search",
  "star",
  "home",
  "message",
  "settings",
  "lock",
  "file",
  "fuel",
  "speed",
  "truck",
  "cart",
  "idea",
  "add",
  "none",
] as const;
const askChipSchema = z.object({
  label: z.string().min(1),
  line: z.string().optional(),
  icon: z.enum(ASK_ICONS).optional(),
});
export const askSchema = z.discriminatedUnion("kind", [
  z.object({
    id: z.string(),
    kind: z.literal("answers"),
    question: z.string().min(1),
    // A short name for what is asked ("Who it's for"), put before the
    // pick in the message it sends.
    about: z.string().optional(),
    chips: z.array(askChipSchema).min(1),
    several: z.boolean().optional(),
    // The board's things that show the same question: a comparison table, or
    // the ways side by side. A tap there answers it too.
    shows: z.array(z.string()).optional(),
    // The label of the answer Doodle recommends.
    recommended: z.string().optional(),
    // The question is the Expert's: its box, with what it noticed.
    expert: expertNoteSchema.optional(),
    // What the Expert says about Doodle's question, asked under it.
    note: expertNoteSchema.optional(),
    // `bolt`: left to the builder, under the Expert's question.
    answered: z
      .object({ picked: z.array(z.string()) })
      .or(z.object({ own: z.literal(true) }))
      .or(z.object({ bolt: z.literal(true) }))
      .optional(),
  }),
  // A question only a sketch answers (more than a tap): the chat shows no
  // question box, the board moves to the sketch and Send there answers it.
  z.object({
    id: z.string(),
    kind: z.literal("sketch"),
    question: z.string().min(1),
    shows: z.array(z.string()).min(1),
    answered: z
      .object({ picked: z.array(z.string()) })
      .or(z.object({ own: z.literal(true) }))
      .optional(),
  }),
  z.object({
    id: z.string(),
    kind: z.literal("confirm"),
    statement: z.string().min(1),
    answered: z
      .object({ picked: z.array(z.string()) })
      .or(z.object({ own: z.literal(true) }))
      .optional(),
  }),
  // What they'll get, when nothing open matters for the product: two to
  // four lines, with Hand off and Change something. Answered with yes (hand
  // it off) or in their own words.
  z.object({
    id: z.string(),
    kind: z.literal("ready"),
    lines: z.array(z.string().min(1)).min(2).max(4),
    // The Expert read the plan: how many points are left to the builder.
    read: z.object({ left: z.number().int().min(0) }).optional(),
    // Only the lines. (Earlier cards also drew journeys, settled points or
    // checks; they are not kept: they stay in the plan.)
    answered: z
      .object({ picked: z.array(z.string()) })
      .or(z.object({ own: z.literal(true) }))
      .optional(),
  }),
  // (Older chats) What you'll get, shown before a hand-off (decision 0075): the result
  // in a few lines and the plan's lines that would change it, with
  // Doodle's pick for each; pressed with yes (Looks right) agrees them.
  z.object({
    id: z.string(),
    kind: z.literal("result"),
    result: z.array(z.string().min(1)).min(2).max(4),
    picks: z
      .array(
        z.object({
          id: z.string(),
          title: z.string().min(1),
          why: z.string().optional(),
        }),
      )
      .max(3),
    answered: z
      .object({ picked: z.array(z.string()) })
      .or(z.object({ own: z.literal(true) }))
      .optional(),
  }),
]);
export type Ask = z.infer<typeof askSchema>;

// A question put to the team, on the chat and, when it names them, on the
// board's things (decision 0110).
export type Question = Extract<Ask, { kind: "answers" | "sketch" }>;

export const isQuestion = (ask: Ask): ask is Question =>
  ask.kind === "answers" || ask.kind === "sketch";

// The words a tap sends to the chat: "about: answer", or the answers alone.
export function pickedWords(ask: Ask, picked: string[]): string {
  const words = picked.join(", ");
  return ask.kind === "answers" && ask.about ? `${ask.about}: ${words}` : words;
}
