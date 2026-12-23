// What the board says about each card in Review, read from its last
// review-ready note: what was not seen (not-seen.ts) and the design rules
// its run learned (learned.ts).

import type { Card } from "../../../cards/cards.ts";
import type { BoardCard } from "./decide.ts";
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

// The same for the listed cards, reading only those in Review: while the
// builder is off the board is not worked, but Review still shows them.
export async function reviewMarksIn(
  listed: Card[],
  read: (cards: Card[]) => Promise<BoardCard[]>,
): Promise<Map<number, ReviewSays>> {
  const review = listed.filter((card) => card.stage === "review");
  return reviewMarks(await read(review));
}
