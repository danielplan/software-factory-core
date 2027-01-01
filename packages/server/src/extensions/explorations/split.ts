// Split it: a hand-off too big for one card (over the team's limit,
// hand-off-result.ts) is handed off as its parts (parts.ts), each a thin piece that
// works on its own, in the order to build. Each becomes a card in To do
// that waits for the one before it (blocked by): the builder builds them
// one after another, each with its own pull request, from the same agreed
// prototype. Split on the first hand-off, it is made at once from the
// spec just written, without being Planned first.

import type { Exploration, KobbleStore } from "@software-factory/core";

import type { Cards } from "../../cards/cards.ts";
import { Refused } from "../../refused.ts";
import {
  cardText,
  type HandedOff,
  type LeftAlone,
  withoutLater,
  type Written,
} from "./hand-off-result.ts";
import {
  finishedCards,
  planWritten,
  replacedLeftovers,
  startedCard,
} from "./hand-off-cards.ts";
import { partText } from "./parts.ts";
import type { ReadyCheck, Waiting } from "../../cards/readiness.ts";

// The agreed prototype's branch, and the reading of each part's plan for
// what the owner still has to decide, or what is Kobble's (readiness.ts).
type SplitMore = { prototype?: string; mocks?: string; ready?: ReadyCheck };

// Handed off split: the parts' cards, made in the backlog, each waiting
// for the one before, then put in To do (so the builder never sees one in
// To do before it waits); marked meanwhile as a hand-off not finished
// (hand-off-cards.ts). An exploration of a Backlog issue fills in that
// issue with the first part. Each card is remembered on the exploration
// (its `partCards`) the moment it is made: a hand-off that fails on the
// way (linking, moving) carries on with those cards when tried again, each
// written again as its part is now, and linking and moving again change
// nothing that is already so. Cards an earlier try made for parts there
// are no more of are closed as replaced.
async function handOffParts(
  store: KobbleStore,
  cards: Cards,
  exploration: Exploration,
  kept: Written,
  { prototype, mocks = "", ready }: SplitMore,
): Promise<{
  made: { number: number; url: string }[];
  waits: Waiting;
  left: LeftAlone[];
}> {
  const parts = kept.parts ?? [];
  if (parts.length < 2)
    throw new Refused(
      `${exploration.id} has no parts to split it into: the spec writer kept it as one card. Hand it off as one card, or keep exploring to make it smaller.`,
    );
  const made: { number: number; url: string }[] = [];
  const left: LeftAlone[] = [];
  const texts: string[] = [];
  for (const [index, part] of parts.entries()) {
    const written: Written = {
      spec: partText(part, index, parts, kept.spec),
      estimate: part.estimate,
    };
    const card = await startedCard(store, cards, exploration, {
      title: `${exploration.title}, part ${String(index + 1)}: ${part.title}`,
      stage: "backlog",
      text: `${cardText(written, exploration, prototype)}${mocks}`,
      index,
    });
    made.push(card);
    if (card.left) left.push(card.left);
    texts.push(written.spec);
  }
  for (const [index, card] of made.entries()) {
    const before = made[index - 1];
    if (before) await cards.dependOn(card.number, before.number);
  }
  const numbers = made.map((card) => card.number);
  const [first] = numbers;
  if (first !== undefined)
    left.push(
      ...(await replacedLeftovers(store, cards, exploration, {
        first,
        count: numbers.length,
      })),
    );
  const waits = await finishedCards(
    cards,
    made.map((card, at) => ({
      number: card.number,
      text: texts[at] ?? "",
      since: planWritten(exploration),
    })),
    ready,
  );
  return { made, waits, left };
}

// The exploration handed off as its parts' cards, and closed: handoff.md
// lists them, and the first is the card it was handed off as.
export async function handOffSplit(
  store: KobbleStore,
  cards: Cards,
  exploration: Exploration,
  written: Written,
  more: SplitMore = {},
): Promise<HandedOff> {
  const { made, waits, left } = await handOffParts(
    store,
    cards,
    exploration,
    written,
    more,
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
    issue: first.number,
    url: first.url,
    estimate: written.estimate,
    parts: made,
    ...(waits.length > 0 ? { waits } : {}),
    ...(left.length > 0 ? { leftAlone: left } : {}),
  };
}
