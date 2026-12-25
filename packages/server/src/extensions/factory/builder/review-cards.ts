// What the board says about each card in Review, read from its last
// review-ready note: what was not seen (not-seen.ts) and the design rules
// its run learned (learned.ts).

import type { Asking } from "../../../api.ts";
import type { Card } from "../../../cards/cards.ts";
import { askingOf, type BoardCard } from "./decide.ts";
import { lastReviewReady, unprovenCards } from "./not-seen.ts";
import { learnedOf, type NotSeenSummary } from "./protocol.ts";

export type ReviewSays = {
  notSeen: NotSeenSummary | null;
  learned: string[];
};

export function reviewMarks(
  board: Parameters<typeof unprovenCards>[0],
): Map<number, ReviewSays> {
  const unproven = unprovenCards(board);
  const marks = new Map<number, ReviewSays>();
  for (const card of board) {
    if (card.stage !== "review") continue;
    const notSeen = unproven.get(card.number) ?? null;
    const learned = learnedOf(lastReviewReady(card.thread)?.body ?? "");
    if (notSeen || learned.length > 0)
      marks.set(card.number, { notSeen, learned });
  }
  return marks;
}

// What the board still says of the cards in Review with the builder and the
// coach both off: their marks, and their questions (a merge asks one while
// off too). The questions of the other cards stay as they were.
export async function inReviewIn(
  listed: Card[],
  read: (cards: Card[]) => Promise<BoardCard[]>,
  asking: Asking[],
): Promise<[Map<number, ReviewSays>, Asking[]]> {
  const review = listed.filter((card) => card.stage === "review");
  const board = await read(review);
  const others = new Set(
    listed
      .filter((card) => card.stage !== "review" && card.stage !== "done")
      .map((card) => card.number),
  );
  return [
    reviewMarks(board),
    [...asking.filter((one) => others.has(one.number)), ...askingOf(board)],
  ];
}

// The board was shown before its questions were worked out: when the cards
// that ask changed, the page is told once more.
export function tellIfNew(
  before: Asking[],
  asking: Asking[],
  page: { onChange: () => void },
): void {
  const who = (list: Asking[]) => list.map((one) => one.number).join();
  if (who(before) !== who(asking)) page.onChange();
}
