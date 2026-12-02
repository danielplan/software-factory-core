// The reviewers of an exploration: the UI expert and the tech expert, whom
// the team calls over to a thing on the board (or who raise their hand by
// themselves), each looking in a conversation of its own. What each look
// gave is kept beside the board (reviews.json): the question it asked back,
// one sentence, and a few numbered notes, each with what the team did with
// it. What the reviewers learned from the team's answers is kept for the
// whole factory (kobble/reviewers/learned.json), so the next look starts
// from it.

import { z } from "zod";

const text = z.string().trim().min(1);

export const REVIEWERS = ["ui", "tech"] as const;
export type Reviewer = (typeof REVIEWERS)[number];

// Where a note's knowledge came from: what is in front of it (the
// prototype, the code), what the team decided (the plan, the board), the
// product's own rules (its docs), general knowledge (a named rule) or the
// web (a page).
export const NOTE_SOURCES = [
  "prototype",
  "code",
  "plan",
  "product_docs",
  "general_knowledge",
  "web",
] as const;

// What the team did with a note: nothing yet, asked to fix it (Doodle takes
// it up), or kept it as it is (with why, when they said).
export const NOTE_STATES = ["open", "fix", "kept"] as const;

export const reviewNoteSchema = z.strictObject({
  n: z.number().int().positive(),
  // The thing on the board it is about; none for the board as a whole.
  on: z.string().nullable(),
  // Where it is: a screen and its part, or a line of the plan.
  where: text,
  // What could happen, in a line.
  what: text,
  // What to do instead, or the decision to make, in a line.
  suggestion: text,
  // The longer why, shown on Why?.
  why: z.string(),
  // The tech expert's: whether it is hard or easy to change later, and when
  // the team's way is fine as it is.
  undo: z.enum(["hard", "easy"]).optional(),
  fineIf: z.string().optional(),
  sourceKind: z.enum(NOTE_SOURCES),
  source: z.string(),
  state: z.enum(NOTE_STATES),
  reason: z.string().optional(),
});
export type ReviewNote = z.infer<typeof reviewNoteSchema>;

// A look: looking now, asking the team one thing back, done (with its
// notes) or failed (with why).
export const REVIEW_STATUSES = ["looking", "asking", "done", "failed"] as const;

export const reviewSchema = z.strictObject({
  id: z.string().regex(/^R-\d+$/),
  by: z.enum(REVIEWERS),
  // The thing the team pointed it at first (it always looks at the whole
  // board); none when they pointed at nothing.
  on: z.string().nullable(),
  // What the team asked, when they asked something.
  asked: z.string().nullable(),
  // Who called it: the team, Doodle (asked to by the team) or itself, with
  // a raised hand.
  called: z.enum(["team", "doodle", "hand"]),
  status: z.enum(REVIEW_STATUSES),
  started: z.iso.datetime(),
  finished: z.iso.datetime().nullable(),
  // Its conversation, to go on with it once the team answered.
  session: z.string(),
  // The one thing it asked back, and the team's answer.
  question: z.string().nullable(),
  answer: z.string().nullable(),
  // Its one sentence once it looked.
  said: z.string().nullable(),
  notes: z.array(reviewNoteSchema),
  // Why it failed.
  problem: z.string().nullable(),
  // A raised hand stays up until the team has seen it.
  seen: z.boolean(),
  // What was on the board when it looked (each thing, a prototype with how
  // often it was changed), so the next look knows what is new.
  saw: z.array(z.string()),
});
export type Review = z.infer<typeof reviewSchema>;

export const reviewsSchema = z.strictObject({
  reviews: z.array(reviewSchema),
});
export type Reviews = z.infer<typeof reviewsSchema>;

// What the reviewers learned about the team: a few lines, each from what
// the team kept or changed, which the team can change or take away.
export const learnedLineSchema = z.strictObject({
  id: z.string().regex(/^L-\d+$/),
  by: z.enum([...REVIEWERS, "all"]),
  text: text,
  // What it was learned from, in a few words.
  from: z.string(),
  added: z.iso.datetime(),
});
export type LearnedLine = z.infer<typeof learnedLineSchema>;

export const learnedSchema = z.strictObject({
  lines: z.array(learnedLineSchema).max(30),
});
export type Learned = z.infer<typeof learnedSchema>;
