// The cards of the board as the Factory page lists them: the tracker's
// card, the pull request the builder opened for it, whether it was merged
// and taken back out, and its marks.

import type { CardView } from "../../../api.ts";
import {
  type Card,
  estimateOf,
  isPlanned,
  marksOf,
} from "../../../cards/cards.ts";
import type { BoardCard } from "./decide.ts";
import type { SeenPullRequests } from "./seen-pull-requests.ts";

export function cardViewsOf(
  listed: Card[],
  seen: SeenPullRequests,
  reverted: (number: number) => boolean,
  estimates: ReadonlyMap<number, string> = new Map(),
): CardView[] {
  return listed.map(
    ({ number, title, stage, column, url, closed, labels }) => ({
      number,
      title,
      stage,
      column,
      url,
      ...seen.of(number),
      closed,
      asks: false,
      ...marksOf(labels),
      reverted: reverted(number),
      estimate: estimates.get(number) ?? null,
    }),
  );
}

// The estimate each Planned card carries in its text, by number.
export function estimatesOf(board: BoardCard[]): Map<number, string> {
  const found = new Map<number, string>();
  for (const card of board) {
    const estimate = isPlanned(card.labels) ? estimateOf(card.body) : null;
    if (estimate) found.set(card.number, estimate);
  }
  return found;
}
