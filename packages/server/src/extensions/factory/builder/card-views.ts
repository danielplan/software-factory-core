// The cards of the board as the Factory page lists them: the tracker's
// card, the pull request the builder opened for it, whether it was merged
// and taken back out, and its marks.

import type { CardView } from "../../../api.ts";
import { type Card, marksOf } from "../../../cards/cards.ts";
import type { SeenPullRequests } from "./seen-pull-requests.ts";

export function cardViewsOf(
  listed: Card[],
  seen: SeenPullRequests,
  reverted: (number: number) => boolean,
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
    }),
  );
}
