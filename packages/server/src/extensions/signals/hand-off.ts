// Hand off one of Sieve's things (a bug): the signals added to the open card
// it is the same as (the issues among them moved into it), or the oldest issue
// in it moved to To do (no new card), or a new card in To do; with what Sieve
// saw when it tried the bug out. The card gets no plan: Bolt plans it when it
// builds it. It is labelled a bug. A thing with a ticket on the board is
// that issue itself: it moves to To do as it is.

import type { KobbleStore } from "@software-factory/core";

import type { Cards } from "../../cards/cards.ts";
import { addToCard, fixSignals, handOffToIssue } from "./actions.ts";
import { closeTicket, issuesOf, movedInto } from "./issue-acts.ts";
import { writeEdit } from "./issue-words.ts";
import { recurringLine } from "./recurring.ts";
import type { SortGroup } from "./sorter-helpers.ts";
import { tryOutCardText } from "./try-out-card.ts";

// What was done: how it is told in Done, and where it went.
export type HandedOff = {
  did: "card" | "added" | "moved";
  to: string | null;
};

async function handOffGroup(
  group: SortGroup,
  on: { store: KobbleStore; project: string; cards: () => Cards },
): Promise<HandedOff> {
  const { store, cards } = on;
  const more = [
    recurringLine(group),
    tryOutCardText(group, { store, project: on.project }),
  ]
    .filter(Boolean)
    .join("\n\n");
  const issues = issuesOf(
    group.signals.flatMap((one) => store.get("signals", one) ?? []),
  );
  const ticket = group.ticket?.number ?? null;
  if (ticket !== null && group.card === null)
    return await handOffTicket(group, ticket, on, more);
  if (group.card !== null)
    return await addedToCard(group, group.card, on, more);
  if (issues.length > 0) {
    const { card } = await handOffToIssue(store, group.signals, cards, more);
    await cards().setType?.(card, "bug");
    return { did: "card", to: `#${String(card)}` };
  }
  const [first] = await fixSignals(
    store,
    group.signals,
    cards,
    group.title,
    more,
  );
  return { did: "card", to: first?.to ?? null };
}

// The signals added to the open card the thing is the same as; its own
// ticket moved into that card.
async function addedToCard(
  group: SortGroup,
  card: number,
  on: { store: KobbleStore; cards: () => Cards },
  more: string,
): Promise<HandedOff> {
  const { store, cards } = on;
  const issues = issuesOf(
    group.signals.flatMap((one) => store.get("signals", one) ?? []),
  );
  await addToCard(store, group.signals, cards, card, more);
  const { number, borrowed } = group.ticket ?? {};
  if (number && !borrowed)
    await closeTicket(cards(), number, `Moved into #${String(card)}`);
  return {
    did: issues.length > 0 ? "moved" : "added",
    to: `#${String(card)}`,
  };
}

// The ticket goes to To do as it is; the issues it came from are closed as
// moved into it. What people said does not go with it.
async function handOffTicket(
  group: SortGroup,
  number: number,
  on: { store: KobbleStore; cards: () => Cards },
  more: string,
): Promise<HandedOff> {
  const { store } = on;
  const connected = on.cards();
  const signals = group.signals.flatMap((id) => store.get("signals", id) ?? []);
  // A person's edit not on the issue yet: written before the card moves.
  await writeEdit(connected, group);
  await connected.move(number, "todo");
  if (group.type === "bug") await connected.setType?.(number, "bug");
  if (more) await connected.comment(number, more);
  for (const signal of signals)
    store.put("signals", {
      ...signal,
      status: "fixed",
      to: `#${String(number)}`,
    });
  await movedInto(connected, issuesOf(signals), number);
  return { did: "card", to: `#${String(number)}` };
}

// One after the other, as each makes a card and changes the list. `finish`
// takes them off the page together when the run ends; the first that fails
// stops the rest, and the ones with a card leave all the same.
export async function handOffGroups<Done>(
  groups: readonly SortGroup[],
  on: { store: KobbleStore; project: string; cards: () => Cards },
  finish: (group: SortGroup, handed: HandedOff) => Done,
): Promise<Done[]> {
  const handed: [SortGroup, HandedOff][] = [];
  const done: Done[] = [];
  try {
    for (const group of groups)
      handed.push([group, await handOffGroup(group, on)]);
  } finally {
    for (const [group, one] of handed) done.push(finish(group, one));
  }
  return done;
}
