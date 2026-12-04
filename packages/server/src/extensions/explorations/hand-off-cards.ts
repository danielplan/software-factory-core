// A hand-off's cards and the marks it leaves on them: each names the
// exploration it was planned in ("explored: <title>"), so the team tells it
// apart from an ordinary card; and, until the hand-off has finished (the
// cards made, waiting for each other and in To do), that it is not finished
// yet ("factory: hand-off not finished"), taken off as the last step. A
// board that keeps no labels has no marks.
//
// A card is made once: the issue is remembered on the exploration (its
// `partCards`, in order: one for a hand-off as one card) the moment it
// exists, and a hand-off tried again carries on with the cards remembered,
// written again with what it hands off now (title and text), never making
// a second set. The Backlog issue an exploration started from is a
// person's: it is the first card, its words kept and the plan added. Cards
// an earlier try made that the hand-off no longer needs (it split into
// fewer parts, or is one card now) are closed as replaced.

import type { Exploration, KobbleStore } from "@software-factory/core";

import type { Stage } from "../../api.ts";
import {
  type Cards,
  exploredLabel,
  isHandOffLabel,
  UNFINISHED_LABEL,
} from "../../cards/cards.ts";

type Wanted = {
  title: string;
  // Where a new card is made: To do for a card on its own (a board may
  // have no Backlog column), the backlog for a split's parts, put in To do
  // only once they wait for each other.
  stage: Stage;
  text: string;
  // Its place among the hand-off's cards (the first: 0).
  index: number;
};

// The card, made or the earlier one written again, and marked.
export async function startedCard(
  store: KobbleStore,
  cards: Cards,
  exploration: Exploration,
  wanted: Wanted,
): Promise<{ number: number; url: string }> {
  const card = await filledIn(store, cards, exploration, wanted);
  await cards.addLabels?.(card.number, [
    exploredLabel(exploration.title),
    UNFINISHED_LABEL,
  ]);
  return card;
}

async function filledIn(
  store: KobbleStore,
  cards: Cards,
  exploration: Exploration,
  { title, text, stage, index }: Wanted,
): Promise<{ number: number; url: string }> {
  const made = (number: number) => {
    remember(store, exploration.id, index, number);
  };
  const started = index === 0 ? exploration.issue : undefined;
  const earlier = started ?? remembered(store, exploration.id)[index];
  if (!earlier) {
    const card = await cards.create(title, text, stage, (one) => {
      made(one.number);
    });
    return { number: card.number, url: card.url };
  }
  made(earlier);
  const { url } = await cards.bring(earlier);
  // A person's issue keeps its title and words; a card the factory made
  // is written again (a board without rewriting gets the plan added).
  if (!started && cards.rewrite) await cards.rewrite(earlier, title, text);
  else await cards.writePlan(earlier, text);
  return { number: earlier, url };
}

// The cards an earlier try made beyond the `count` wanted now: closed as
// not planned, replaced by the hand-off's first card (a note on both),
// their hand-off marks taken off, and taken off the board; then forgotten.
// One at a time, so a failure on the way leaves the rest remembered, to be
// closed when tried again.
export async function replacedLeftovers(
  store: KobbleStore,
  cards: Cards,
  exploration: Exploration,
  { first, count }: { first: number; count: number },
): Promise<void> {
  if (remembered(store, exploration.id).length <= count) return;
  const listed = await cards.list();
  for (;;) {
    const kept = remembered(store, exploration.id);
    const number = kept.at(-1);
    if (kept.length <= count || number === undefined) return;
    const card = listed.find((one) => one.number === number);
    if (card && number !== first && number !== exploration.issue) {
      const marks = card.labels.filter(isHandOffLabel);
      if (marks.length > 0) await cards.removeLabels?.(number, marks);
      if (!card.closed) await cards.replace(number, first);
      await cards.remove?.(number);
    }
    forget(store, exploration.id, kept.length - 1);
  }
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

// The hand-off's cards remembered on the exploration, read again each
// time: the store has the latest.
function remembered(store: KobbleStore, id: string): number[] {
  return store.get("explorations", id)?.partCards ?? [];
}

function remember(
  store: KobbleStore,
  id: string,
  index: number,
  number: number,
): void {
  const now = store.get("explorations", id);
  if (!now) return;
  if (now.partCards?.[index] === number) return;
  const partCards = [...(now.partCards ?? [])];
  partCards[index] = number;
  store.put("explorations", { ...now, partCards });
}

// Only the first `count` cards stay remembered.
function forget(store: KobbleStore, id: string, count: number): void {
  const now = store.get("explorations", id);
  if (!now?.partCards) return;
  store.put("explorations", {
    ...now,
    partCards: now.partCards.slice(0, count),
  });
}
