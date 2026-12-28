// The question as it is kept under Doodle's message, built from what Doodle
// gave the `ask` tool; refused with why when it does not fit.

import { randomUUID } from "node:crypto";

import type { Ask, Board } from "@software-factory/core";

import { Refused, refuseAny } from "../../refused.ts";
import { boardAnswers, sketchShown } from "./question-board.ts";

type Chip = Extract<Ask, { kind: "answers" }>["chips"][number];

// How many answers a question has: two or three. How long each is stays
// Doodle's guide's advice (short enough to tap and read at a glance), never
// a refusal.
export const ASK_LIMITS = { chips: { min: 2, max: 3 } };

// What you'll get (ready): 2 to 4 lines, in the product's own words.
export const READY_LINES = { min: 2, max: 4 };

// The ready card as kept under Doodle's message: only the lines Doodle gave.
// Refused with why when the lines do not fit.
export function readyOf(lines: string[]): Ask {
  const given = lines.map((one) => one.trim()).filter(Boolean);
  const { min, max } = READY_LINES;
  if (given.length < min || given.length > max)
    refuseAny({ lines: `give ${String(min)} to ${String(max)} lines` });
  return {
    id: `ask-${randomUUID().slice(0, 8)}`,
    kind: "ready",
    lines: given,
  };
}

// What Doodle gives the `ask` tool.
export type Asked = {
  // `answered`: no new question, the team's words answered the open one.
  kind: "answers" | "sketch" | "ready" | "answered";
  question?: string;
  // The board's things that show the question too, and the answer
  // recommended (its label).
  shows?: string[];
  recommended?: string;
  about?: string;
  chips?: Chip[];
  several?: boolean;
  lines?: string[];
  // answers: the finding of the Expert's it asks about; ready: what Doodle
  // settled itself.
  finding?: string;
  settled?: { finding: string; how: string }[];
};

// The question as kept under Doodle's message, from what it gave; refused
// with why when it does not fit (too few or too many answers).
// `ready` is readyOf's, which needs the board.
export function askOf(asked: Asked, board: Board): Ask {
  if (asked.kind === "ready") return readyOf(asked.lines ?? []);
  const id = `ask-${randomUUID().slice(0, 8)}`;
  const question = asked.question?.trim() ?? "";
  const shows = asked.shows?.length ? asked.shows : undefined;
  const sayIt: Record<string, string> = question
    ? {}
    : { question: "say the question you ask" };
  if (asked.kind === "sketch") {
    refuseAny(
      shows ? sayIt : { ...sayIt, shows: "name the sketch that answers it" },
    );
    sketchShown(board, shows as string[]);
    return { id, kind: "sketch", question, shows: shows as string[] };
  }
  const given = shows ? boardAnswers(board, shows) : givenAnswers(asked);
  refuseAny({ ...sayIt, ...(shows ? {} : chipsRefused(given.chips)) });
  return answersAsk({ id, question, shows }, given, asked);
}

function answersAsk(
  ask: { id: string; question: string; shows: string[] | undefined },
  given: { chips: Chip[]; recommended?: string },
  asked: Asked,
): Ask {
  const { id, question, shows } = ask;
  const recommended = recommendedIn(given, asked.recommended);
  const about = asked.about?.trim();
  return {
    id,
    kind: "answers",
    question,
    ...(about ? { about } : {}),
    chips: given.chips,
    ...(shows ? { shows } : {}),
    ...(recommended ? { recommended } : {}),
    ...(asked.several && !shows ? { several: true } : {}),
  };
}

function givenAnswers(asked: Asked): { chips: Chip[]; recommended?: string } {
  const chips = (asked.chips ?? []).map((chip) => ({
    label: chip.label.trim(),
    ...(chip.line?.trim() ? { line: chip.line.trim() } : {}),
    ...(chip.icon ? { icon: chip.icon } : {}),
  }));
  return { chips };
}

// The label recommended: the one Doodle names, else the table's.
function recommendedIn(
  given: { chips: Chip[]; recommended?: string },
  asked: string | undefined,
): string | undefined {
  const named = asked?.trim();
  if (!named) return given.recommended;
  if (!given.chips.some((chip) => chip.label === named))
    throw new Refused("Recommend one of the answers, by its label.");
  return named;
}

// Why the answers do not fit: too few or too many, empty, or the same.
function chipsRefused(chips: Chip[]): Record<string, string> {
  const { min, max } = ASK_LIMITS.chips;
  const refused: Record<string, string> = {};
  if (chips.length < min || chips.length > max)
    refused["chips"] = `give ${String(min)} to ${String(max)} short answers`;
  if (chips.some((chip) => !chip.label))
    refused["label"] = "each answer needs its words";
  else if (new Set(chips.map((chip) => chip.label)).size < chips.length)
    refused["label"] = "each answer different";
  return refused;
}
