// A hand-off's cards can reach To do some other way than the hand-off
// itself: a person moves them, or the board does. Such a hand-off is done:
// its exploration counts as handed off, and handing off again would only
// rewrite cards that are waiting for the builder, or being built. So the
// cards on the board are looked at when an exploration is opened and before
// it is handed off again. A card is past Backlog once it is in To do or
// further along, or closed.

import type { KobbleStore } from "@software-factory/core";

import type { Stage } from "../../api.ts";
import { type Card, type Cards, UNFINISHED_LABEL } from "../../cards/cards.ts";
import {
  type HandedOff,
  type LeftAlone,
  withoutLater,
} from "./hand-off-result.ts";

// The stages after To do: the builder has the card, or is done with it.
const BEING_BUILT: readonly Stage[] = ["doing", "review", "done"];

type Place = { stage: Stage | null; closed: boolean };

// The builder has the card (or has had it), or it is closed: a hand-off
// never rewrites or closes it.
export function isBeingBuilt({ stage, closed }: Place): boolean {
  return closed || (stage !== null && BEING_BUILT.includes(stage));
}

// To do or further along, or closed: no longer waiting in Backlog.
function isPastBacklog(place: Place): boolean {
  return isBeingBuilt(place) || place.stage === "todo";
}

export function leftAlone({ number, stage, closed }: Card): LeftAlone {
  return { number, stage: closed ? "done" : stage };
}

// The exploration's remembered cards, when each is on the board and all are
// past Backlog; none otherwise (also while it has no remembered cards).
function pastBacklog(
  store: KobbleStore,
  id: string,
  listed: Card[],
): Card[] | null {
  const now = store.get("explorations", id);
  const numbers = now?.partCards ?? [];
  if (now?.status !== "exploring" || numbers.length === 0) return null;
  const found = numbers.map((number) =>
    listed.find((one) => one.number === number),
  );
  const all = found.filter((one) => one !== undefined);
  return all.length === numbers.length && all.every(isPastBacklog) ? all : null;
}

// The exploration handed off, as its cards on the board say: the status
// and its first card as after a hand-off, the mark that it is not finished
// off each card. Its cards are left as they are.
export async function settleOnBoard(
  store: KobbleStore,
  cards: Cards,
  id: string,
  listed: Card[],
): Promise<Card[] | null> {
  const found = pastBacklog(store, id, listed);
  const first = found?.[0];
  if (!found || !first) return null;
  for (const card of found)
    if (card.labels.includes(UNFINISHED_LABEL))
      await cards.removeLabels?.(card.number, [UNFINISHED_LABEL]);
  const now = store.get("explorations", id);
  if (!now) return null;
  const list = found.map((one) => `#${String(one.number)}`).join(", ");
  store.saveHandoff(
    id,
    `# ${now.title}\n\nHanded off as ${list}: its cards reached To do or further on the board.\n`,
  );
  store.put("explorations", {
    ...withoutLater(now),
    status: "handed-off",
    work: first.number,
  });
  return found;
}

// Looks at the board for these explorations (the open ones with remembered
// cards only, one reading for all: a done exploration has nothing to settle,
// and the board is read over the network) and settles each one whose cards
// are past Backlog, then tells `settled` (the prototypes stop). A board
// that cannot be read changes nothing; a hand-off under way is left to
// itself.
export async function settleExplorations(
  on: {
    store: () => KobbleStore;
    cards: () => Cards;
    handingOff: (id: string) => boolean;
    settled: (id: string) => Promise<void>;
  },
  ids: string[],
): Promise<void> {
  const store = on.store();
  const open = ids.filter(
    (id) =>
      !on.handingOff(id) &&
      store.get("explorations", id)?.status === "exploring" &&
      (store.get("explorations", id)?.partCards?.length ?? 0) > 0,
  );
  if (open.length === 0) return;
  try {
    const cards = on.cards();
    const listed = await cards.list();
    for (const id of open)
      if (await settleOnBoard(store, cards, id, listed)) await on.settled(id);
  } catch {
    // The board cannot be read now: the page shows what it knows.
  }
}

// The hand-off asked again for an exploration whose cards are all past
// Backlog: settled, nothing written, the cards named; none otherwise.
export async function alreadyHandedOff(
  store: KobbleStore,
  connected: () => Cards,
  id: string,
): Promise<HandedOff | null> {
  if ((store.get("explorations", id)?.partCards?.length ?? 0) === 0)
    return null;
  const cards = connected();
  const found = await settleOnBoard(store, cards, id, await cards.list());
  const [begun] = found ?? [];
  if (!found || !begun) return null;
  return {
    issue: begun.number,
    url: begun.url,
    estimate: null,
    already: true,
    leftAlone: found.map(leftAlone),
  };
}

// What the pages do when they are read: `settleExplorations` for the
// explorations asked, the prototypes of a settled one taken away.
export function settling(
  on: { store: () => KobbleStore; cards: () => Cards },
  handOffs: { has: (id: string) => boolean },
  prototypes: { removeAll: (id: string) => Promise<unknown> },
): (ids: string[]) => Promise<void> {
  return (ids) =>
    settleExplorations(
      {
        store: on.store,
        cards: on.cards,
        handingOff: (id) => handOffs.has(id),
        settled: async (id) => {
          await prototypes.removeAll(id);
        },
      },
      ids,
    );
}
