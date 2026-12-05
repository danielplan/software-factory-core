// Ideas compared as cards of their own: while a prototype's lane forks into
// two or more ideas, the board draws each idea as a card of its own
// (`<prototype>~<variant>`), the cards together in one group named after
// the prototype, and the choice's arrow into the first. The first card carries
// the path the team came from; each card runs its own idea. The prototype
// stays one thing on the board: a card moved moves it, a card picked picks
// it. Plain rules, so they are checked.

import type { Lane } from "./lane.ts";

const MARK = "~";

// The card of one idea of a prototype.
export function ideaCardId(prototype: string, idea: string): string {
  return `${prototype}${MARK}${idea}`;
}

// The thing a card is: the prototype for an idea's card, else itself.
export function thingIdOf(id: string): string {
  const at = id.indexOf(MARK);
  return at === -1 ? id : id.slice(0, at);
}

// One idea's lane: its own running box; the first card also the path the
// team came from, with the stub of the folded ideas.
export function laneOfIdea(lane: Lane, idea: string, first: boolean): Lane {
  const tip = lane.boxes.find((box) => box.live && box.variant === idea);
  if (!tip) return { ...lane, variants: [] };
  const path = first ? lane.boxes.filter((box) => !box.live) : [];
  const col = path.reduce((most, box) => Math.max(most, box.col + 1), 0);
  const boxes = [...path, { ...tip, lane: 0, col: first ? col : 0 }];
  const ids = new Set([...boxes.map((box) => box.id), "stub"]);
  return {
    boxes,
    lines: lane.lines.filter((line) => ids.has(line.from) && ids.has(line.to)),
    folded: first ? lane.folded : [],
    fork: null,
    variants: [],
  };
}

// Where an idea's card goes when the person placed the prototype: the
// cards in a row from its place, the gap between them.
export const CARD_GAP = 40;

export function placeOfCard(
  place: { x: number; y: number },
  widths: number[],
  at: number,
): { x: number; y: number } {
  const before = widths
    .slice(0, at)
    .reduce((sum, width) => sum + width + CARD_GAP, 0);
  return { x: place.x + before, y: place.y };
}
