// A hand-off's cards and the marks it leaves on them: each names the
// exploration it was planned in ("explored: <title>"), so the team tells it
// apart from an ordinary card; and, until the hand-off has finished (the
// cards made, waiting for each other and in To do), that it is not finished
// yet ("factory: hand-off not finished"), taken off as the last step. A
// card is made once: the issue is told to `made` the moment it exists, to
// be remembered on the exploration, and a hand-off tried again fills in
// that one (`earlier`) instead of making a second. A board that keeps no
// labels has no marks.

import type { Exploration } from "@software-factory/core";

import type { Stage } from "../../api.ts";
import {
  type Cards,
  exploredLabel,
  UNFINISHED_LABEL,
} from "../../cards/cards.ts";

type Wanted = {
  title: string;
  // Where a new card is made: To do for a card on its own (a board may
  // have no Backlog column), the backlog for a split's parts, put in To do
  // only once they wait for each other.
  stage: Stage;
  text: string;
  // The card made for it before (on an earlier try, or the Backlog issue
  // the exploration started from), when there is one.
  earlier: number | null | undefined;
  made: (number: number) => void;
};

// The card, made or the earlier one filled in, and marked.
export async function startedCard(
  cards: Cards,
  exploration: Exploration,
  wanted: Wanted,
): Promise<{ number: number; url: string }> {
  const card = await filledIn(cards, wanted);
  await cards.addLabels?.(card.number, [
    exploredLabel(exploration.title),
    UNFINISHED_LABEL,
  ]);
  return card;
}

async function filledIn(
  cards: Cards,
  { title, text, stage, earlier, made }: Wanted,
): Promise<{ number: number; url: string }> {
  if (!earlier) {
    const card = await cards.create(title, text, stage, (one) => {
      made(one.number);
    });
    return { number: card.number, url: card.url };
  }
  made(earlier);
  await cards.bring(earlier);
  await cards.writePlan(earlier, text);
  const { url } = await cards.show(earlier);
  return { number: earlier, url };
}

// The hand-off of these cards is finished: in To do, the mark off.
export async function finishedCards(
  cards: Cards,
  numbers: number[],
): Promise<void> {
  for (const number of numbers) await cards.move(number, "todo");
  for (const number of numbers)
    await cards.removeLabels?.(number, [UNFINISHED_LABEL]);
}
