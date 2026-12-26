// The cards of the board as the Factory page lists them: the tracker's
// card, the pull request the builder opened for it, and its marks.

import type { Hold } from "./hold.ts";
import type { MergeQueue } from "./merge-queue.ts";
import type { ReviewSays } from "./review-cards.ts";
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

// The cards as last read, each with what the board knows of it this moment.
export function withMarks(
  cards: CardView[],
  marks: {
    signsOn: (number: number) => Partial<CardView>;
    asks: (number: number) => boolean;
    hinted: ReadonlySet<number>;
    answered: ReadonlyMap<number, string>;
    inReview: ReadonlyMap<number, ReviewSays>;
    holding: Pick<Hold, "keeps">;
    merges: Pick<MergeQueue, "of">;
  },
): CardView[] {
  return cards.map((card) => ({
    ...card,
    ...marks.signsOn(card.number),
    asks: marks.asks(card.number),
    hint: marks.hinted.has(card.number),
    answered: marks.answered.get(card.number) ?? null,
    proven: marks.inReview.get(card.number)?.proven ?? null,
    verdict: marks.inReview.get(card.number)?.verdict ?? null,
    waitsForHold: marks.holding.keeps(card.number),
    merging: marks.merges.of(card.number),
  }));
}
