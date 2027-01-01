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
// fewer parts, or is one card now) are closed as replaced. A card the builder
// has (In progress, in Review, Done) is never written again nor closed: it
// is left as it is, and the hand-off says so (hand-off-seen.ts).

import type { Exploration, KobbleStore } from "@software-factory/core";

import type { Stage } from "../../api.ts";
import {
  type Card,
  type CardDetail,
  type Cards,
  exploredLabel,
  isHandOffLabel,
  PLANNED_LABEL,
  UNFINISHED_LABEL,
} from "../../cards/cards.ts";
import { shownNow } from "../../cards/shown-now.ts";
import {
  type ReadyCheck,
  readyOrHold,
  type Waiting,
} from "../../cards/readiness.ts";
import type { LeftAlone } from "./hand-off-result.ts";
import { isBeingBuilt, leftAlone } from "./hand-off-seen.ts";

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

// The card, made or the earlier one written again, and marked; one the
// builder has is left as it is, and said so in `left`.
export async function startedCard(
  store: KobbleStore,
  cards: Cards,
  exploration: Exploration,
  wanted: Wanted,
  // Marked Planned as well: longer than the team's limit.
  planned = false,
): Promise<{ number: number; url: string; left?: LeftAlone }> {
  const card = await filledIn(store, cards, exploration, wanted);
  if (!card.left)
    await cards.addLabels?.(card.number, [
      exploredLabel(exploration.title),
      UNFINISHED_LABEL,
      ...(planned ? [PLANNED_LABEL] : []),
    ]);
  return card;
}

async function filledIn(
  store: KobbleStore,
  cards: Cards,
  exploration: Exploration,
  { title, text, stage, index }: Wanted,
): Promise<{ number: number; url: string; left?: LeftAlone }> {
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
  const building = await beingBuilt(cards, earlier);
  if (building)
    return { number: earlier, url: building.url, left: leftAlone(building) };
  const { url } = await cards.bring(earlier);
  // A person's issue keeps its title and words; a card the factory made
  // is written again (a board without rewriting gets the plan added).
  if (!started && cards.rewrite) await cards.rewrite(earlier, title, text);
  else await cards.writePlan(earlier, text);
  return { number: earlier, url };
}

// The card of a hand-off (hand-off-cards.ts): made in To do and marked,
// the mark that it is not finished taken off last. The card is remembered
// on the exploration (the first of its `partCards`) the moment it is made,
// before it goes on the board, so a hand-off that fails in between carries
// on with that card when tried again, never making a second one; one an
// exploration of a Backlog issue fills in is that issue. Cards an earlier
// try made as a split's other parts are closed as replaced by this one.
export async function handedOffCard(
  store: KobbleStore,
  cards: Cards,
  exploration: Exploration,
  text: string,
  more: { ready?: ReadyCheck; planned?: boolean } = {},
): Promise<{
  card: { number: number; url: string };
  waits: Waiting;
  left: LeftAlone[];
}> {
  const card = await startedCard(
    store,
    cards,
    exploration,
    { title: exploration.title, text, stage: "todo", index: 0 },
    more.planned === true,
  );
  const left = await replacedLeftovers(store, cards, exploration, {
    first: card.number,
    count: 1,
  });
  const waits = await finishedCards(
    cards,
    [{ number: card.number, text, since: planWritten(exploration) }],
    more.ready,
  );
  return { card, waits, left: [...(card.left ? [card.left] : []), ...left] };
}

// The cards an earlier try made beyond the `count` wanted now: closed as
// not planned, replaced by the hand-off's first card (a note on both),
// their hand-off marks taken off, and taken off the board; then forgotten.
// One at a time, so a failure on the way leaves the rest remembered, to be
// closed when tried again. A card the builder has is not closed: it is
// forgotten as a part of this hand-off, left as it is, and returned.
export async function replacedLeftovers(
  store: KobbleStore,
  cards: Cards,
  exploration: Exploration,
  { first, count }: { first: number; count: number },
): Promise<LeftAlone[]> {
  const left: LeftAlone[] = [];
  if (remembered(store, exploration.id).length <= count) return left;
  const listed = await cards.list();
  for (;;) {
    const kept = remembered(store, exploration.id);
    const number = kept.at(-1);
    if (kept.length <= count || number === undefined) return left;
    const card = listed.find((one) => one.number === number);
    if (card && number !== first && number !== exploration.issue) {
      const kept = await closedUnlessBuilt(cards, card, first);
      if (kept) left.push(kept);
    }
    forget(store, exploration.id, kept.length - 1);
  }
}

// A leftover card closed as replaced by the first, its marks off and off
// the board; one the builder has is left as it is (the unfinished mark
// off) and returned.
async function closedUnlessBuilt(
  cards: Cards,
  card: Card,
  first: number,
): Promise<LeftAlone | null> {
  if (builderHas(card)) {
    await cards.removeLabels?.(card.number, [UNFINISHED_LABEL]);
    return leftAlone(card);
  }
  const marks = card.labels.filter(isHandOffLabel);
  if (marks.length > 0) await cards.removeLabels?.(card.number, marks);
  if (!card.closed) await cards.replace(card.number, first);
  await cards.remove?.(card.number);
  return null;
}

// When the exploration's plan was written: when it was kept for later, or
// else since the exploration began.
export const planWritten = (exploration: Exploration): string =>
  exploration.later?.since ?? exploration.created;

// The hand-off of these cards is finished: each in To do, the mark off,
// unless its plan still leaves a decision to the owner, or is Kobble's to fix
// (readiness.ts): that card waits in the backlog, and is told here. A card the
// builder already took stays where it is: the card is made in To do and
// marked unfinished a moment later, and a builder that read the board in
// between started it; moving it after the owner check put a card being
// built back in To do.
export async function finishedCards(
  cards: Cards,
  handed: { number: number; text: string; since?: string }[],
  check?: ReadyCheck,
): Promise<Waiting> {
  const waits: Waiting = [];
  for (const { number, text, since } of handed) {
    if (await taken(cards, number)) continue;
    const held = await readyOrHold(cards, number, text, check, since);
    if (held) waits.push({ number, ...held });
  }
  for (const { number } of handed)
    await cards.removeLabels?.(number, [UNFINISHED_LABEL]);
  return waits;
}

// Whether the builder has the card already; a board that cannot say is
// taken as no.
async function taken(cards: Cards, number: number): Promise<boolean> {
  return (await beingBuilt(cards, number)) !== null;
}

// The card, when the builder has it (or is done with it); none when not,
// or when the board cannot say.
async function beingBuilt(
  cards: Cards,
  number: number,
): Promise<CardDetail | null> {
  try {
    const card = await shownNow(cards, number);
    return isBeingBuilt(card) ? card : null;
  } catch {
    return null;
  }
}

// A card an earlier try made, still the builder's: In progress, in Review
// or Done. A closed card that lost its hand-off marks was closed as
// replaced by this hand-off, not built.
function builderHas(card: Card): boolean {
  const built = isBeingBuilt({ stage: card.stage, closed: false });
  return built && (!card.closed || card.labels.some(isHandOffLabel));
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
