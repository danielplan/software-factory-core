// The cards of the board as the Factory page lists them: the tracker's
// card, the pull request the builder opened for it, whether it was merged
// and taken back out, and its marks.

import type { CardView } from "../../../api.ts";
import {
  type Card,
  type Cards,
  estimateOf,
  isPlanned,
  marksOf,
} from "../../../cards/cards.ts";
import { asksIfItWorked } from "./decide.ts";
import type { SeenPullRequests } from "./seen-pull-requests.ts";

export function cardViewsOf(
  listed: Card[],
  seen: SeenPullRequests,
  reverted: (number: number) => boolean,
  estimates: ReadonlyMap<number, string> = new Map(),
): CardView[] {
  return listed.map(
    ({ number, title, stage, column, url, closed, labels, waitsFor }) => ({
      number,
      title,
      stage,
      column,
      url,
      waitsFor,
      ...seen.of(number),
      closed,
      asks: false,
      ...marksOf(labels),
      reverted: reverted(number),
      estimate: estimates.get(number) ?? null,
    }),
  );
}

// The estimate each Planned card carries in its text, by number: read for
// these cards only, each time the board is read, so it shows with the
// builder off too. A card whose text cannot be read has none shown.
export async function estimatesOf(
  listed: Card[],
  cards: Cards,
): Promise<Map<number, string>> {
  const found = new Map<number, string>();
  await Promise.all(
    listed
      .filter((card) => isPlanned(card.labels))
      .map(async (card) => {
        const detail = await cards.show(card.number, card).catch(() => null);
        const estimate = detail ? estimateOf(detail.body) : null;
        if (estimate) found.set(card.number, estimate);
      }),
  );
  return found;
}

// The cards that ask "did it work?": closed or in Done, not waiting for an
// answer to something else.
export function askingIfItWorked(
  listed: Card[],
  waiting: ReadonlySet<number>,
): Set<number> {
  return new Set(
    listed
      .filter((card) =>
        asksIfItWorked({
          ...card,
          pullRequest: null,
          awaitsAnswer: waiting.has(card.number),
        }),
      )
      .map((card) => card.number),
  );
}
