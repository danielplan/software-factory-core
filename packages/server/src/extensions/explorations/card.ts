// The plan card of an exploration: the kobold writes it while the team
// talks (its `plan` tool), one part of the plan at a time (product, UI/UX,
// tech, testing), each line agreed by the team, left to Doodle by them
// ("you decide", with why), or Doodle's own idea, which holds back any
// hand-off until the team has answered it. What is still missing is its
// agenda: the kobold reads it with the board every turn. The team agrees to
// a proposed line or questions any line on the page. At hand-off the card is
// the spec (cardSpec), as the kobold wrote it.

import {
  ASKED_AREAS,
  type Board,
  type Estimate,
  PLAN_AREAS,
  type PlanArea,
  type PlanCard,
  type PlanLine,
  isDoodlesIdea,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";
import type { HandOffPart } from "./parts.ts";
import {
  decisionsSpec,
  drawingsSpec,
  picturesLine,
  picturesSpec,
} from "./card-pictures.ts";
import type { Pictured } from "./drawing-pictures.ts";

export const EMPTY_CARD: PlanCard = {
  product: [],
  uiux: [],
  tech: [],
  testing: [],
};

// The areas as the kobold and the builder read them.
const AREA_NAMES: Record<PlanArea, string> = {
  product: "Product",
  uiux: "UI/UX",
  tech: "Tech",
  testing: "Testing",
};

// A line as the kobold writes it: a new one (no id), or one changed.
export type LineIn = {
  id?: string;
  text?: string;
  agreed?: boolean;
  // The team said "you decide" (their words are the why).
  handedOver?: boolean;
  why?: string;
};

// What a part of the plan still needs: nothing written (missing), only the
// kobold's proposals (proposed), or decided by the team (agreed). A
// questioned line keeps its area open. Testing never asks the team.
export type AreaState = "missing" | "proposed" | "agreed";

export function areaState(card: PlanCard | null, area: PlanArea): AreaState {
  const lines = card?.[area] ?? [];
  if (lines.length === 0) return "missing";
  if (area === "testing") return "agreed";
  const open = lines.some((one) => !one.agreed || one.questioned);
  return open ? "proposed" : "agreed";
}

export function areasOf(card: PlanCard | null) {
  return {
    product: areaState(card, "product"),
    uiux: areaState(card, "uiux"),
    tech: areaState(card, "tech"),
  };
}

// The next free line id over the whole card: l-1, l-2…
function nextId(card: PlanCard): string {
  const taken = PLAN_AREAS.flatMap((area) =>
    card[area].map((one) => Number(one.id.slice(2))),
  );
  return `l-${String(Math.max(0, ...taken) + 1)}`;
}

function lineOf(line: PlanLine, change: LineIn): PlanLine {
  const text = change.text?.trim() || line.text;
  const agreed = change.agreed ?? line.agreed;
  const next: PlanLine = { id: line.id, text, agreed };
  if (!agreed) {
    const why = change.why?.trim() ?? line.why;
    if (why) next.why = why;
    // Handed over stays until the team agrees or Doodle says otherwise.
    if (change.handedOver ?? line.handedOver) next.handedOver = true;
  }
  // A line the team questioned is answered once the kobold changes it.
  return next;
}

// An area's lines, written by the kobold: lines changed (by id) or added,
// and lines taken off. The whole card back.
export function writeLines(
  card: PlanCard,
  area: PlanArea,
  lines: LineIn[],
  remove: string[] = [],
): PlanCard {
  let now = card[area].filter((one) => !remove.includes(one.id));
  let next = { ...card, [area]: now };
  for (const change of lines) {
    const at = now.findIndex((one) => one.id === change.id);
    const before = now[at];
    if (change.id && !before)
      throw new Refused(`${AREA_NAMES[area]} has no line ${change.id}.`);
    if (before) {
      now = now.with(at, lineOf(before, change));
    } else {
      if (!change.text?.trim()) throw new Refused("A new line needs words.");
      const fresh = { id: nextId(next), text: "", agreed: false };
      now = [...now, lineOf(fresh, change)];
    }
    next = { ...next, [area]: now };
  }
  return next;
}

// The estimate and, when the team asked to split it, the parts, as the kobold gives
// them; none takes them off.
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

// What a person does to a line on the page: agree to it, question it, or
// say how it should change (then said in the conversation at once).
export type LineAct =
  | { act: "agree"; lines: string[] }
  | { act: "question"; line: string }
  | { act: "change"; line: string; words: string };

export function lineAct(card: PlanCard, act: LineAct): PlanCard {
  const ids = act.act === "agree" ? act.lines : [act.line];
  const next = { ...card };
  let found = 0;
  for (const area of PLAN_AREAS)
    next[area] = card[area].map((one) => {
      if (!ids.includes(one.id)) return one;
      found += 1;
      if (act.act !== "agree") return { ...one, questioned: true };
      return { id: one.id, text: one.text, agreed: true };
    });
  if (found === 0) throw new Refused("There is no such line on the card.");
  return next;
}

// What a person did to the card, in words the kobold hears.
export function lineWords(card: PlanCard, act: LineAct): string {
  const text = (id: string) =>
    PLAN_AREAS.flatMap((area) => card[area]).find((one) => one.id === id)
      ?.text ?? id;
  const named = (id: string) => id + " (“" + text(id) + "”)";
  if (act.act === "change")
    return `About “${text(act.line)}” in the plan: ${act.words}`;
  if (act.act === "question") return "questioned card line " + named(act.line);
  return "agreed to card lines " + act.lines.map(named).join(", ");
}

// The lines Doodle thought of itself: not agreed by the team and not handed
// over by them ("you decide"), in every part of the plan, testing too.
export function doodlesIdeas(card: PlanCard | null): PlanLine[] {
  return PLAN_AREAS.flatMap((area) => card?.[area] ?? []).filter(isDoodlesIdea);
}

// Why nothing is handed off yet, when Doodle's own ideas are still open;
// null when there are none.
export function ideasHeldBack(card: PlanCard | null): string | null {
  const ideas = doodlesIdeas(card);
  const [one] = ideas;
  if (!one) return null;
  const many = ideas.length > 1;
  const ids = ideas.map((idea) => idea.id).join(", ");
  return [
    `I assumed ${String(ideas.length)} ${many ? "things" : "thing"}; let's go through ${many ? "them" : "it"} (${ids}):`,
    "the plan holds lines the team never answered.",
    'Ask them one at a time with your pick: each Yes, Change, or "you decide".',
    "Nothing is handed off before, and no summary of what they'll get is shown.",
  ].join(" ");
}

function stateWords(line: PlanLine): string {
  if (line.agreed) return "agreed";
  return line.handedOver
    ? "left to you by the team"
    : "DOODLE'S IDEA, not confirmed";
}

function lineText(line: PlanLine): string {
  const state = stateWords(line);
  const why = line.why ? `; why: ${line.why}` : "";
  const asked = line.questioned ? "; QUESTIONED by the team" : "";
  return `  - ${line.id} (${state}${why}${asked}): ${line.text}`;
}

function estimateText(card: PlanCard): string {
  if (!card.estimate) return "Estimate: none yet.";
  const { low, high } = card.estimate;
  const parts = card.parts
    ? ", " +
      String(card.parts.length) +
      " parts written (no cards yet: hand_off with split makes them)"
    : "";
  return `Estimate: ${String(low)}-${String(high)} minutes${parts}.`;
}

// The card as the kobold reads it every turn, and what is still open.
export function cardText(card: PlanCard | null): string {
  const now = card ?? EMPTY_CARD;
  const areas = PLAN_AREAS.map((area) => {
    const state = areaState(card, area);
    const lines = now[area].map(lineText);
    const pictures = area === "testing" ? [] : picturesLine(now, area);
    return [`- ${AREA_NAMES[area]} (${state}):`, ...lines, ...pictures].join(
      "\n",
    );
  });
  const open = ASKED_AREAS.filter((area) => areaState(card, area) !== "agreed");
  const questioned = PLAN_AREAS.flatMap((area) => now[area]).filter(
    (one) => one.questioned,
  );
  const ideas = doodlesIdeas(card);
  const openWords = open.map(
    (area) => AREA_NAMES[area] + " (" + areaState(card, area) + ")",
  );
  return [
    "The plan card:",
    ...areas,
    estimateText(now),
    open.length > 0
      ? `Still open: ${openWords.join(", ")}.`
      : "Nothing open: every part is agreed.",
    ...(ideas.length > 0
      ? [
          `Doodle's ideas not confirmed by the team: ${ideas.map((one) => one.id).join(", ")}: ask them, one at a time, before any hand-off.`,
        ]
      : []),
    ...(questioned.length > 0
      ? [
          `Questioned by the team: ${questioned.map((one) => one.id).join(", ")}: take them up first.`,
        ]
      : []),
  ].join("\n");
}

// Whether the kobold has written anything on the card.
export function hasCard(card: PlanCard | null): card is PlanCard {
  return card !== null && PLAN_AREAS.some((area) => card[area].length > 0);
}

function specLine(line: PlanLine): string {
  if (line.agreed) return `- ${line.text}`;
  const why = line.why ? ` (${line.why})` : "";
  return `- _Proposed:_ ${line.text}${why}`;
}

function estimateWords(estimate: Estimate): string {
  const like = estimate.like.map((one) => "#" + String(one)).join(", ");
  const told = like ? "; like " + like : "";
  return `ESTIMATE: ${String(estimate.low)}-${String(estimate.high)} minutes${told}`;
}

// The card as the spec the hand-off reads (spec-writer.ts' shape): the
// four parts, the estimate line and, when asked to split, the parts.
export function cardSpec(
  card: PlanCard,
  board?: Board,
  pictured?: Pictured,
): string {
  const areas = PLAN_AREAS.flatMap((area) => {
    const lines = card[area].map(specLine);
    if (lines.length === 0 && area === "testing") return [];
    const shown =
      lines.length > 0 ? lines : ["- _Proposed:_ the builder decides."];
    return [
      `### ${AREA_NAMES[area]}`,
      ...shown,
      ...picturesSpec(card, area),
      "",
    ];
  });
  const estimate = card.estimate ? [estimateWords(card.estimate)] : [];
  const parts = (card.parts ?? []).flatMap((part, at) => [
    "",
    `### Part ${String(at + 1)}: ${part.title}`,
    part.spec,
    estimateWords(part.estimate),
  ]);
  return [
    ...areas,
    ...decisionsSpec(board),
    ...drawingsSpec(board, pictured),
    ...estimate,
    ...(parts.length > 0 ? ["", "SPLIT", ...parts] : []),
  ]
    .join("\n")
    .trim();
}
