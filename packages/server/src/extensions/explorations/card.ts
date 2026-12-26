// What goes with an exploration's plan (plan-text.ts): the estimate of the
// builder's time and, when the team asked to split it, the parts (card.json),
// the plan as the agents read it, and as the spec a hand-off takes: the text
// as written, with the decisions and drawings on its board.

import type {
  Board,
  Estimate,
  KobbleStore,
  PlanCard,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { decisionsSpec, drawingsSpec } from "./card-pictures.ts";
import type { Pictured } from "./drawing-pictures.ts";
import type { HandOffPart } from "./parts.ts";
import { planNow, unanswered } from "./plan-text.ts";

// The estimate and, when the team asked to split it, the parts, as the
// kobold gives them; none takes them off.
export function withEstimate(
  card: PlanCard,
  estimate: Estimate | null,
  parts: HandOffPart[] = [],
): PlanCard {
  const next = { ...card };
  delete next.estimate;
  delete next.parts;
  if (estimate) {
    if (!(estimate.low > 0 && estimate.high >= estimate.low))
      throw new Refused(
        "An estimate goes from the fewest to the most minutes.",
      );
    next.estimate = estimate;
  }
  if (parts.length === 1)
    throw new Refused("Split into two parts or more, or none.");
  if (parts.length > 0) next.parts = parts;
  return next;
}

export function estimateText(card: PlanCard | null): string {
  if (!card?.estimate) return "Estimate: none yet.";
  const { low, high } = card.estimate;
  const parts = card.parts
    ? ", " +
      String(card.parts.length) +
      " parts written (no cards yet: hand_off with split makes them)"
    : "";
  return `Estimate: ${String(low)}-${String(high)} minutes${parts}.`;
}

// The plan as an agent reads it, every turn.
export function planReading(store: KobbleStore, id: string): string {
  const card = store.card(id);
  const plan = planNow(store, id);
  const open = store.plan(id) === null ? unanswered(card) : [];
  return [
    "The plan:",
    plan || "(nothing written yet)",
    estimateText(card),
    ...(open.length > 0
      ? [
          `From before, never answered by the team, so not in the plan: ${open.join("; ")}. Bring them up in the talk.`,
        ]
      : []),
  ].join("\n");
}

function estimateWords(estimate: Estimate): string {
  const like = estimate.like.map((one) => "#" + String(one)).join(", ");
  const told = like ? "; like " + like : "";
  return `ESTIMATE: ${String(estimate.low)}-${String(estimate.high)} minutes${told}`;
}

// The plan as the spec the hand-off reads (spec-writer.ts' shape): the text,
// the board's decisions and drawings, the estimate line and, when asked to
// split, the parts.
export function planSpec(
  plan: string,
  card: PlanCard | null,
  board?: Board,
  pictured?: Pictured,
): string {
  const estimate = card?.estimate ? [estimateWords(card.estimate)] : [];
  const parts = (card?.parts ?? []).flatMap((part, at) => [
    "",
    `### Part ${String(at + 1)}: ${part.title}`,
    part.spec,
    estimateWords(part.estimate),
  ]);
  return [
    pointedAt(plan, pictured),
    "",
    ...decisionsSpec(board),
    ...drawingsSpec(board, pictured),
    ...estimate,
    ...(parts.length > 0 ? ["", "SPLIT", ...parts] : []),
  ]
    .join("\n")
    .trim();
}

// A plan's picture points at a card (`![caption](card:card-3)`); sent, it is
// the picture taken of the card, or its caption when none could be made.
export const cardRefs = (plan: string): string[] =>
  [...plan.matchAll(/!\[[^\]\n]*\]\(card:([\w-]+)\)/g)].map(
    (found) => found[1] ?? "",
  );

function pointedAt(plan: string, pictured?: Pictured): string {
  return plan.replaceAll(
    /!\[([^\]\n]*)\]\(card:([\w-]+)\)/g,
    (_all, caption: string, card: string) => {
      const picture = pictured?.get(card);
      return picture
        ? `![${caption}](${picture.link})`
        : `(Picture: ${caption}, on the board's ${card}.)`;
    },
  );
}
