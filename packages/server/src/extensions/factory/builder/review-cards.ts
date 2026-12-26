// What the board says about each card in Review, and the newest ones in
// Done, read from its last note that keeps a page: how much is ticked, and
// Try it's word (review-note.ts).

import type { Asking } from "../../../api.ts";
import type { Card, Cards } from "../../../cards/cards.ts";
import { askingOf, type BoardCard } from "./decide.ts";
import { type Shown, shownOf } from "./review-note.ts";
import type { KeptDetails } from "./snapshot.ts";

export type ReviewSays = Shown;

function reviewMarks(
  board: readonly Pick<BoardCard, "number" | "stage" | "thread">[],
): Map<number, ReviewSays> {
  const marks = new Map<number, ReviewSays>();
  for (const card of board) {
    if (card.stage !== "review") continue;
    const shown = shownOf(card.thread);
    if (shown.proven || shown.verdict) marks.set(card.number, shown);
  }
  return marks;
}

// Done shows its newest cards first and this many of them until asked for
// all (the page's DONE_SHOWN): only these are read, so a long Done column
// costs no more than that.
const DONE_READ = 6;

async function doneMarks(
  listed: Card[],
  read: (card: Card) => Promise<{ comments: { body: string }[] }>,
): Promise<Map<number, ReviewSays>> {
  const newest = listed
    .filter((card) => card.closed || card.stage === "done")
    .sort((a, b) => b.number - a.number)
    .slice(0, DONE_READ);
  const marks = new Map<number, ReviewSays>();
  await Promise.all(
    newest.map(async (card) => {
      // One that cannot be read shows no word, and nothing else stops.
      const detail = await read(card).catch(() => null);
      const shown = detail ? shownOf(detail.comments) : null;
      if (shown?.verdict) marks.set(card.number, shown);
    }),
  );
  return marks;
}

// What the board still says of the cards in Review with the builder and the
// coach both off: their marks, and their questions (a merge asks one while
// off too). The questions of the other cards stay as they were.
async function inReviewIn(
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

// The words the board shows: of the cards in Review, and of the newest
// ones in Done.
export class ReviewWords {
  private review = new Map<number, ReviewSays>();
  private done = new Map<number, ReviewSays>();

  marks(): Map<number, ReviewSays> {
    return new Map([...this.review, ...this.done]);
  }

  note(board: Parameters<typeof reviewMarks>[0]): void {
    this.review = reviewMarks(board);
  }

  // With the builder and the coach off, the cards in Review are read here;
  // the questions that are then known.
  async readReview(...args: Parameters<typeof inReviewIn>): Promise<Asking[]> {
    const [review, asking] = await inReviewIn(...args);
    this.review = review;
    return asking;
  }

  async readDone(
    listed: Card[],
    kept: Pick<KeptDetails, "of">,
    { cards, builder }: { cards: Cards; builder?: string },
  ): Promise<void> {
    this.done = await doneMarks(listed, (card) =>
      kept.of(card, cards, builder),
    );
  }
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
