// What a hand-off made: its card (or, split, the first of its cards), and
// how the kobold tells the team. A hand-off whose estimate (estimate.ts) is
// over the team's limit makes its card as usual, marked Planned: it waits
// in To do, shown above it on the Factory page, until the team says Let in.

import {
  type Estimate,
  type Exploration,
  reproText,
} from "@software-factory/core";

import type { Stage } from "../../api.ts";
import type { PastBuild } from "../../plugs/work.ts";
import { estimateLine, spanOf, splitEstimate } from "./estimate.ts";
import type { SpecInput, SpecWriter } from "./spec-writer.ts";
import type { Waiting } from "../../cards/readiness.ts";
import { type HandOffPart, partsOf } from "./parts.ts";

// A card a hand-off left as it was, and where it is (hand-off-seen.ts).
export type LeftAlone = { number: number; stage: Stage | null };

// Handed off as a card (or, split, as several: the first is `issue`).
export type HandedOff = {
  issue: number;
  url: string;
  estimate: Estimate | null;
  // Longer than the team's limit: the card is Planned, not yet in line.
  planned?: boolean;
  parts?: { number: number; url: string }[];
  // The cards whose plan still leaves a decision to the owner: they wait
  // in the backlog with the question, not in To do (readiness.ts).
  waits?: Waiting;
  // Cards the hand-off left as they were, since the builder has them or
  // they are in To do already, and where each is (hand-off-seen.ts).
  leftAlone?: LeftAlone[];
  // Every card was past Backlog already: nothing was written, the
  // exploration counts as handed off.
  already?: boolean;
};

export type Written = {
  spec: string;
  estimate: Estimate | null;
  parts?: HandOffPart[];
};

export function withoutLater(exploration: Exploration): Exploration {
  const rest = { ...exploration };
  delete rest.later;
  return rest;
}

// The spec, written now with the last built cards to compare with, and its
// estimate taken off it; the short summary when it cannot be written.
export async function writeEstimated(
  write: SpecWriter | undefined,
  input: Omit<SpecInput, "past">,
  past: (() => Promise<PastBuild[]>) | undefined,
): Promise<Written> {
  const builds = past ? await past().catch(() => [] as PastBuild[]) : [];
  const text = await write?.({ ...input, past: builds });
  if (!text) return { spec: input.summary, estimate: null };
  const { text: whole, parts } = partsOf(text);
  return { ...splitEstimate(whole), ...(parts.length > 0 ? { parts } : {}) };
}

// The card's text: the spec, its estimate in words, how to reproduce each
// bug it heard from a test, and the hidden mark.
export function cardText(
  written: Written,
  exploration: Exploration,
  prototype: string | undefined,
): string {
  const told = written.estimate ? `\n\n${estimateLine(written.estimate)}` : "";
  const repros = exploration.heard.flatMap((one) =>
    one.repro ? [`\n\n${reproText(one.repro)}`] : [],
  );
  const explored = `Explored in ${exploration.id}: read \`factory/kobble/explorations/${exploration.id}/\` (conversation.md, board.json, pictures/) when the card leaves something open.`;
  const mark = `<!-- factory:kobble exploration=${exploration.id} prototype=${prototype ?? "none"} -->`;
  return `${written.spec}${told}${repros.join("")}\n\n${explored}\n\n${mark}`;
}

// What Doodle tells the team of cards held for an answer: each waits in the
// backlog, with its question on the card.
function waitingWords(waits: Waiting): string {
  if (waits.length === 0) return "";
  const list = waits
    .map((one) => `#${String(one.number)} asks: ${one.question}`)
    .join(" ");
  return ` The plan still leaves a decision to the team, so the card waits in the backlog, with the question on it, instead of going to To do: ${list} Tell the team; once they answer on the card, it goes to To do.`;
}

const STAGE_WORDS: Record<string, string> = {
  todo: "in To do",
  doing: "being built (In progress)",
  review: "being built (in Review)",
  done: "built (Done)",
};

// Which cards were left alone, and why: the builder has them.
function leftWords(left: LeftAlone[]): string {
  const each = left.map(
    (one) =>
      `#${String(one.number)} is already ${STAGE_WORDS[one.stage ?? ""] ?? "past Backlog"}`,
  );
  if (each.length === 0) return "";
  const one = each.length === 1;
  return ` ${each.join("; ")}, so ${one ? "it was" : "they were"} left as ${one ? "it is" : "they are"}, not written again.`;
}

// What Doodle hears after handing off on the team's yes.
export function handOffAnswer(handed: HandedOff, limit: number): string {
  const left = leftWords(handed.leftAlone ?? []);
  if (handed.already)
    return `The cards of this hand-off were in To do or further on already, so it counts as handed off and nothing was written.${left} The exploration is closed.`;
  return handedOffWords(handed, limit) + left;
}

function handedOffWords(handed: HandedOff, limit: number): string {
  const waits = waitingWords(handed.waits ?? []);
  if (handed.parts) {
    const cards = handed.parts.map((one) => "#" + String(one.number));
    return `Handed off split into ${String(cards.length)} cards, in To do, each waiting for the one before: ${cards.join(", ")}. The builder builds them one after another.${waits} The exploration is closed.`;
  }
  const time = handed.estimate
    ? ` The builder will likely need ${spanOf(handed.estimate)}.`
    : "";
  if (handed.planned)
    return [
      `Handed off as #${String(handed.issue)} (${handed.url}), but as Planned:`,
      `the builder would likely need longer than the ${String(limit)} minutes the team set in Settings › AI models, Builder.${time}`,
      "It waits above To do on the Factory page until the team presses Let in.",
      "Tell the team; only if they ask to make it smaller, hand it off again split.",
      "The exploration is closed.",
    ].join(" ");
  if (handed.waits?.some((one) => one.number === handed.issue))
    return `Handed off as #${String(handed.issue)} (${handed.url}), but not in To do:${waits}${time} The exploration is closed.`;
  return `Handed off as #${String(handed.issue)} (${handed.url}), in To do: the builder takes it from there.${time} The exploration is closed.`;
}
