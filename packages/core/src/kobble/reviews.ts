// The reviewers of an exploration: the UI expert, the tech expert and the
// product expert, whom
// the team calls over to a thing on the board (or who raise their hand by
// themselves), each looking in a conversation of its own. What each look
// gave is kept beside the board (reviews.json): the question it asked back,
// one sentence, and a few numbered notes, each with what the team did with
// it. What the team decided is logged (kobble/reviewers/decisions.json)
// and the house rules it led to are kept for the whole factory
// (kobble/reviewers/house-rules.json), both in git, so the next look starts
// from them.

import { z } from "zod";

const text = z.string().trim().min(1);

export const REVIEWERS = ["ui", "tech", "product"] as const;
export type Reviewer = (typeof REVIEWERS)[number];
// Who a look is from: a reviewer, or the test user (a persona who tried a
// prototype; what they ran into comes back as notes on it).
export const REVIEW_BY = [...REVIEWERS, "test"] as const;
export type ReviewBy = (typeof REVIEW_BY)[number];

// Where a note's knowledge came from: what is in front of it (the
// prototype, the code), what the team decided (the plan, the board), the
// product's own rules (its docs), the reviewer's rulebook (published
// sources), general knowledge (a named principle) or the web (a page).
export const NOTE_SOURCES = [
  "prototype",
  "code",
  "plan",
  "product_docs",
  "rulebook",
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
  // What to do instead, or the decision to make, in a line; none from the
  // test user, who only says what happened.
  suggestion: z.string(),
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
  by: z.enum(REVIEW_BY),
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
  // The panel look it is part of (all three experts at once), when it is.
  round: z.string().optional(),
});
export type Review = z.infer<typeof reviewSchema>;

// A panel look: the three experts look at the whole board at once, each in
// a conversation of its own, and what they found comes back as one short
// list: at most three points, the most important first, each one of their
// notes (with the notes of other experts that say the same).
export const ROUND_STATUSES = ["looking", "done", "failed"] as const;

const noteRef = z.strictObject({
  review: z.string().regex(/^R-\d+$/),
  n: z.number().int().positive(),
});

export const roundSchema = z.strictObject({
  id: z.string().regex(/^P-\d+$/),
  called: z.enum(["team", "doodle", "hand"]),
  status: z.enum(ROUND_STATUSES),
  started: z.iso.datetime(),
  finished: z.iso.datetime().nullable(),
  // The experts' looks in it.
  reviews: z.array(z.string()),
  // The short list: each point is a note, with the ones it stands for.
  points: z.array(z.strictObject({ ...noteRef.shape, also: z.array(noteRef) })),
  // One sentence for the whole look.
  said: z.string().nullable(),
  seen: z.boolean(),
});
export type Round = z.infer<typeof roundSchema>;

export const reviewsSchema = z.strictObject({
  reviews: z.array(reviewSchema),
  rounds: z.array(roundSchema).optional(),
});
export type Reviews = z.infer<typeof reviewsSchema>;

// What the team decided about the reviewers' notes, one entry each time:
// fixed, kept (with its reason) or opened again. Only ever added to, so
// the house rules can always point back to where they came from.
export const DECISION_ACTS = ["fix", "kept", "open"] as const;

export const decisionSchema = z.strictObject({
  id: z.string().regex(/^D-\d+$/),
  at: z.iso.datetime(),
  exploration: z.string(),
  review: z.string(),
  n: z.number().int().positive(),
  by: z.enum(REVIEW_BY),
  what: z.string(),
  suggestion: z.string(),
  act: z.enum(DECISION_ACTS),
  reason: z.string().optional(),
});
export type Decision = z.infer<typeof decisionSchema>;

export const decisionsSchema = z.strictObject({
  decisions: z.array(decisionSchema),
});
export type Decisions = z.infer<typeof decisionsSchema>;

// The team's house rules: what this team decided should always hold ("phone
// first", "one shop for now"), which win over the reviewers' rulebook. A
// reviewer proposes one from the decisions; only the team confirms it. One
// turned down stays, so it is not proposed again.
export const HOUSE_RULE_STATES = ["proposed", "confirmed", "rejected"] as const;

export const houseRuleSchema = z.strictObject({
  id: z.string().regex(/^H-\d+$/),
  by: z.enum([...REVIEWERS, "all"]),
  text: text,
  state: z.enum(HOUSE_RULE_STATES),
  // The decisions it came from.
  from: z.array(z.string()),
  added: z.iso.datetime(),
});
export type HouseRule = z.infer<typeof houseRuleSchema>;

// How the reviewers work for this factory: whether they speak up on their
// own (look by themselves when something they watch changes) or only when
// asked. On unless the team switched it off.
export const reviewerSettingsSchema = z.strictObject({
  speakUp: z.boolean(),
});
export type ReviewerSettings = z.infer<typeof reviewerSettingsSchema>;

export const houseRulesSchema = z.strictObject({
  rules: z.array(houseRuleSchema).max(60),
});
export type HouseRules = z.infer<typeof houseRulesSchema>;
