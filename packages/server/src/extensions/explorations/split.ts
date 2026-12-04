// Split it: a hand-off too big for one card (over the team's limit,
// later.ts) is handed off as its parts (parts.ts), each a thin piece that
// works on its own, in the order to build. Each becomes a card in To do
// that waits for the one before it (blocked by): the builder builds them
// one after another, each with its own pull request, from the same agreed
// prototype. Split on the first hand-off, it is made at once from the
// spec just written, without being kept for later first.

import type { Exploration, KobbleStore } from "@software-factory/core";

import type { Cards } from "../../cards/cards.ts";
import { Refused } from "../../refused.ts";
import {
  cardText,
  type HandedOff,
  withoutLater,
  type Written,
} from "./later.ts";
import { finishedCards, startedCard } from "./hand-off-cards.ts";
import { partText } from "./parts.ts";

// Handed off split: the parts' cards, made in the backlog, each waiting
// for the one before, then put in To do (so the builder never sees one in
// To do before it waits); marked meanwhile as a hand-off not finished
// (hand-off-cards.ts). An exploration of a Backlog issue fills in that
// issue with the first part. Each card is remembered on the exploration
// (its `partCards`) the moment it is made: a hand-off that fails on the
// way (linking, moving) carries on with those cards when tried again, and
// linking and moving again change nothing that is already so.
async function handOffParts(
  store: KobbleStore,
  cards: Cards,
  exploration: Exploration,
  kept: Written,
  prototype: string | undefined,
): Promise<{ number: number; url: string }[]> {
  const parts = kept.parts ?? [];
  if (parts.length < 2)
    throw new Refused(
      `${exploration.id} has no parts to split it into: the spec writer kept it as one card. Hand it off as one card, or keep exploring to make it smaller.`,
    );
  const made: { number: number; url: string }[] = [];
  for (const [index, part] of parts.entries()) {
    const written: Written = {
      spec: partText(part, index, parts, kept.spec),
      estimate: part.estimate,
    };
    const card = await startedCard(cards, exploration, {
      title: `${exploration.title} · ${String(index + 1)}: ${part.title}`,
      stage: "backlog",
      text: cardText(written, exploration, prototype),
      earlier:
        (index === 0 ? exploration.issue : undefined) ??
        remembered(store, exploration.id)[index],
      made: (number) => {
        remember(store, exploration.id, index, number);
      },
    });
    made.push(card);
  }
  for (const [index, card] of made.entries()) {
    const before = made[index - 1];
    if (before) await cards.dependOn(card.number, before.number);
  }
  await finishedCards(
    cards,
    made.map((card) => card.number),
  );
  return made;
}

// The parts' cards remembered on the exploration, read again each time:
// the store has the latest.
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

// The exploration handed off as its parts' cards, and closed: handoff.md
// lists them, and the first is the card it was handed off as.
export async function handOffSplit(
  store: KobbleStore,
  cards: Cards,
  exploration: Exploration,
  written: Written,
  prototype: string | undefined,
): Promise<HandedOff> {
  const made = await handOffParts(
    store,
    cards,
    exploration,
    written,
    prototype,
  );
  const [first] = made;
  if (!first) throw new Refused(`${exploration.id} has no parts.`);
  const list = made.map((one) => `#${String(one.number)}`).join(", ");
  store.saveHandoff(
    exploration.id,
    `# ${exploration.title}\n\n${written.spec}\n\nHanded off split, as ${list}.\n`,
  );
  const now = store.get("explorations", exploration.id) ?? exploration;
  store.put("explorations", {
    ...withoutLater(now),
    status: "handed-off",
    work: first.number,
  });
  return {
    later: false,
    issue: first.number,
    url: first.url,
    estimate: written.estimate,
    parts: made,
  };
}
