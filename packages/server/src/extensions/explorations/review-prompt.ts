// What a reviewer is told when it is called over: who called it and to
// what, the board, the plan card, the prototype it looks at (its branch
// and the pictures of it running, which it must open), what it said before
// in this exploration, the team's house rules and what it turned down for
// a reason. And how its
// answer is read back: the JSON block it ends with.

import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import {
  type Board,
  type Exploration,
  NOTE_SOURCES,
  type Review,
  type ReviewBy,
  type ReviewNote,
} from "@software-factory/core";
import { z } from "zod";

import { boardText } from "./board-things.ts";
import { cardText } from "./card.ts";
import type { PlanCard } from "@software-factory/core";

export const REVIEWER_NAMES: Record<ReviewBy, string> = {
  ui: "UI expert",
  tech: "Tech expert",
  product: "Product expert",
  test: "test user",
};

export type PromptInput = {
  exploration: Exploration;
  board: Board;
  card: PlanCard | null;
  review: Review;
  // The factory's folder (the prototypes' pictures are in it).
  root: string;
  // Its notes before, in this exploration, with what the team did.
  before: Review[];
  // What changed on the board since its last look; none on its first.
  changed: string[] | null;
  // The house rules the team confirmed, for this reviewer.
  rules: string[];
  // Notes of its the team kept, with their reason, anywhere.
  turnedDown: string[];
  products: string;
};

export function reviewPrompt(input: PromptInput): string {
  const { exploration, board, review } = input;
  return [
    `You were called over to exploration ${exploration.id}, "${exploration.title}", ${calledWords(review)}.`,
    "Look at the whole board and the plan, and pick what matters for your part; name in each note the thing it is about.",
    ...changedLines(input.changed),
    review.asked
      ? `They asked: "${review.asked}". Answer that, and do your usual check too.`
      : "They asked nothing: do your usual check.",
    `Today is ${new Date().toISOString().slice(0, 10)}.`,
    "",
    "## The board",
    boardText(exploration, board),
    "",
    "## The plan card",
    cardText(input.card),
    "",
    ...prototypeLines(input),
    "## What you said before in this exploration",
    ...beforeLines(input.before),
    "",
    "## The team's house rules (they decided these; they win over your rulebook)",
    ...(input.rules.length > 0
      ? input.rules.map((rule) => `- ${rule}`)
      : ["(none yet)"]),
    "",
    "## What the team kept as it is before, and why (don't raise it again)",
    ...(input.turnedDown.length > 0
      ? input.turnedDown.map((one) => `- ${one}`)
      : ["(nothing yet)"]),
    "",
    "## The products",
    input.products,
  ].join("\n");
}

function calledWords(review: Review): string {
  const to = review.on
    ? `pointed at ${review.on} (look there first)`
    : "to the whole board";
  if (review.called === "hand")
    return `${to}: nobody called you; you raise your hand because something you watch changed. Speak only if something really matters, otherwise give no notes`;
  if (review.called === "doodle")
    return `${to}, through the explorer, on the team's word`;
  return `${to}, by the team`;
}

// What changed since its last look: where a raised hand looks first.
function changedLines(changed: string[] | null): string[] {
  if (changed === null) return [];
  return changed.length > 0
    ? [
        `New or changed since your last look: ${changed.join(", ")}. Look there first; never raise again what you said before.`,
      ]
    : ["Nothing changed on the board since your last look."];
}

// Every prototype on the board: its branch, and its pictures to open.
function prototypeLines(input: PromptInput): string[] {
  const made = input.board.things.flatMap((one) =>
    one.kind === "prototype" ? [one] : [],
  );
  if (made.length === 0) return ["## No prototype", "(none on the board)", ""];
  return made.flatMap((one) => {
    const pictures = picturesOf(input.root, input.exploration.id, one.key);
    return [
      `## Prototype ${one.key}: ${one.name}`,
      `Its code is on branch \`${one.branch}\`: read it with \`git show ${one.branch}:<path>\`, and what it changed with \`git diff HEAD...${one.branch} --stat\` (leave out node_modules).`,
      pictures.length > 0
        ? `Pictures of it running, one per variant (open each with Read before you judge how it looks): ${pictures.join(", ")}`
        : "No picture of it running yet: judge from its code and say so.",
      ...(one.said ? [`Its maker said: ${one.said}`] : []),
      "",
    ];
  });
}

function picturesOf(root: string, exploration: string, key: string): string[] {
  const folder = join(root, "kobble", "explorations", exploration, "looks");
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((name) => name === `${key}.png` || name.startsWith(`${key}-`))
    .map((name) => join(folder, name));
}

function beforeLines(before: Review[]): string[] {
  const notes = before.flatMap((review) =>
    review.notes.map((note) => {
      const why = note.reason ? `: ${note.reason}` : "";
      return `- (${review.on ?? "board"}) ${note.what} → ${note.suggestion} [${note.state}${why}]`;
    }),
  );
  return notes.length > 0
    ? [...notes, "Never raise again what the team fixed or kept; build on it."]
    : ["(nothing yet)"];
}

// The JSON block a reviewer ends with: one question back, or its notes.
const answerSchema = z.object({
  question_back: z.string().nullish(),
  said: z.string().nullish(),
  notes: z
    .array(
      z.object({
        on: z.string().nullish(),
        where: z.string().min(1),
        what: z.string().min(1),
        suggestion: z.string().min(1),
        why: z.string().optional().default(""),
        undo: z.enum(["hard", "easy"]).nullish().catch(null),
        fine_if: z.string().nullish(),
        source_kind: z.enum(NOTE_SOURCES).catch("general_knowledge"),
        source: z.string().optional().default(""),
      }),
    )
    .max(5)
    .optional()
    .default([]),
});
export type ReviewAnswer = z.infer<typeof answerSchema>;

// The last JSON block of the answer, read; null when there is none that
// fits.
export function readAnswer(text: string): ReviewAnswer | null {
  const parsed = answerSchema.safeParse(lastJson(text));
  return parsed.success ? parsed.data : null;
}

// The JSON an agent ended its answer with: the last fenced block, or from
// the first "{" to the last "}"; null when it is not JSON.
export function lastJson(text: string): unknown {
  const end = text.lastIndexOf("```");
  const start = end > 0 ? text.lastIndexOf("```", end - 1) : -1;
  const fenced =
    start >= 0 ? text.slice(text.indexOf("\n", start) + 1, end) : "";
  const block = fenced.includes("{")
    ? fenced
    : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  try {
    return JSON.parse(block);
  } catch {
    return null;
  }
}

// What a look saw: each thing on the board, a prototype with how often it
// was changed, so the next look knows what is new.
export function sawOf(board: Board): string[] {
  return board.things.flatMap((one) => {
    if (one.kind === "prototype")
      return [`${one.id}@${String(one.changes?.length ?? 0)}`];
    if (one.kind === "mark" || one.kind === "problem" || one.kind === "heard")
      return [];
    return [one.id];
  });
}

// What is on the board now that the last look did not see.
export function changedSince(
  board: Board,
  saw: string[] | null,
): string[] | null {
  if (saw === null) return null;
  const before = new Set(saw);
  const known = new Set(saw.map((one) => one.split("@")[0]));
  return sawOf(board)
    .filter((one) => !before.has(one))
    .map((one) => {
      const id = one.split("@")[0] ?? one;
      return known.has(id) ? `${id} (changed)` : id;
    });
}

// A look's notes as they are kept: at most three, numbered, each on the
// thing it names when that is on the board, else where the team pointed it.
export function notesFrom(
  answer: ReviewAnswer,
  review: Review,
  board: Board,
): ReviewNote[] {
  const things = new Set(board.things.map((one) => one.id));
  return answer.notes.slice(0, 3).map((note, at) => ({
    n: at + 1,
    on: note.on && things.has(note.on) ? note.on : review.on,
    where: note.where,
    what: note.what,
    suggestion: note.suggestion,
    why: note.why,
    ...(note.undo ? { undo: note.undo } : {}),
    ...(note.fine_if?.trim() ? { fineIf: note.fine_if.trim() } : {}),
    sourceKind: note.source_kind,
    source: note.source,
    state: "open",
  }));
}
