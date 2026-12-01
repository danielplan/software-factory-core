// What a reviewer is told when it is called over: who called it and to
// what, the board, the plan card, the prototype it looks at (its branch
// and the pictures of it running, which it must open), what it said before
// in this exploration, and what it learned about the team. And how its
// answer is read back: the JSON block it ends with.

import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import {
  type Board,
  type Exploration,
  type LearnedLine,
  NOTE_SOURCES,
  type Review,
  type Reviewer,
} from "@software-factory/core";
import { z } from "zod";

import { boardText } from "./board-things.ts";
import { cardText } from "./card.ts";
import type { PlanCard } from "@software-factory/core";

export const REVIEWER_NAMES: Record<Reviewer, string> = {
  ui: "UI expert",
  tech: "Tech expert",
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
  learned: LearnedLine[];
  products: string;
};

export function reviewPrompt(input: PromptInput): string {
  const { exploration, board, review } = input;
  const target = review.on
    ? board.things.find((one) => one.id === review.on)
    : undefined;
  return [
    `You were called over to exploration ${exploration.id}, "${exploration.title}", ${calledWords(review)}.`,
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
    ...prototypeLines(input, target),
    "## What you said before in this exploration",
    ...beforeLines(input.before),
    "",
    "## What you learned about this team",
    ...(input.learned.length > 0
      ? input.learned.map((line) => `- ${line.text}`)
      : ["(nothing yet)"]),
    "",
    "## The products",
    input.products,
  ].join("\n");
}

function calledWords(review: Review): string {
  const to = review.on ? `to ${review.on}` : "to the whole board";
  if (review.called === "hand")
    return `${to}: nobody called you; you raise your hand because something you watch changed. Speak only if something really matters, otherwise give no notes`;
  if (review.called === "doodle")
    return `${to}, through the explorer, on the team's word`;
  return `${to}, by the team`;
}

// The prototype it looks at: the one it was called to, or for the whole
// board every prototype there is; its branch, and its pictures to open.
function prototypeLines(
  input: PromptInput,
  target: Board["things"][number] | undefined,
): string[] {
  const made = input.board.things.filter(
    (one) => one.kind === "prototype" && (!target || target.id === one.id),
  );
  if (made.length === 0) return ["## No prototype", "(none on the board)", ""];
  return made.flatMap((one) => {
    if (one.kind !== "prototype") return [];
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
        where: z.string().min(1),
        what: z.string().min(1),
        suggestion: z.string().min(1),
        why: z.string().optional().default(""),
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
