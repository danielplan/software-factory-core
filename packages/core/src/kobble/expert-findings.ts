// What the Expert finds about an exploration, kept beside it (expert.json):
// each finding with what became of it, and whether it has read the whole plan
// once. The findings are never shown as messages of their own: Doodle asks one
// in the Expert's name, or settles it, and what nobody settled goes to the
// builder with the plan.

import { z } from "zod";

const words = z.string().trim().min(1);

// Whether the concept holds together, how the screens work, or what is costly
// or risky in the technical part.
export const FINDING_KINDS = ["product", "screens", "tech"] as const;

// found: not asked yet. asked: the question waits. settled: answered, or
// Doodle dealt with it. left: for the builder to decide. said: only told,
// nothing to decide. dropped: no longer fits.
export const FINDING_STATES = [
  "found",
  "asked",
  "settled",
  "left",
  "said",
  "dropped",
] as const;

export const expertFindingSchema = z.object({
  id: z.string().regex(/^F-\d+$/),
  kind: z.enum(FINDING_KINDS).catch("product"),
  // A few words that say the point.
  title: words,
  // What happens, and what the Expert would do: at most two short sentences
  // together in the box.
  what: words,
  // Empty when `what` says it already.
  todo: z.string().default(""),
  // The same point as a plain statement of what is open, for the builder.
  bolt: words,
  // The page behind Why?, as the HTML of a card.
  why: z.string().default(""),
  // The thing on the board it is about.
  on: z.string().optional(),
  state: z.enum(FINDING_STATES),
  // How it was settled, or what was answered.
  how: z.string().optional(),
  // Written into the plan as left to the builder.
  written: z.boolean().optional(),
});
export type ExpertFinding = z.infer<typeof expertFindingSchema>;

export const expertStateSchema = z.object({
  findings: z.array(expertFindingSchema).default([]),
  // When the whole plan was read once, before what they'll get; and whether
  // that read could look.
  read: z.object({ at: words, ok: z.boolean() }).optional(),
});
export type ExpertState = z.infer<typeof expertStateSchema>;

// What the page shows of a finding: the box of the question or of the note.
export const expertNoteSchema = z.object({
  finding: z.string().optional(),
  title: z.string(),
  what: z.string(),
  why: z.string().default(""),
});
export type ExpertNote = z.infer<typeof expertNoteSchema>;

// A finding the Expert still waits on an answer for, or that goes to the
// builder: what a send writes into the plan.
export const isOpenFinding = (finding: ExpertFinding) =>
  finding.state === "found" ||
  finding.state === "asked" ||
  finding.state === "left";

export const noteOf = (finding: ExpertFinding): ExpertNote => ({
  finding: finding.id,
  title: finding.title,
  what: `${finding.what} ${finding.todo}`.trim(),
  why: finding.why,
});
