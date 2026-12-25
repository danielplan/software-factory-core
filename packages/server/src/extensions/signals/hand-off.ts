// Hand off one of Sieve's things (a bug): the signals added to the open card
// it is the same as (the issues among them moved into it), or the oldest issue
// in it moved to To do (no new card), or a new card in To do; with what Sieve
// saw when it tried the bug out. The card gets no plan: Bolt plans it when it
// builds it. It is labelled a bug. A thing with a ticket on the board is
// that issue itself: it moves to To do as it is.

import type { KobbleStore } from "@software-factory/core";

import { type Cards, RECURRING_LABEL } from "../../cards/cards.ts";
import { Refused } from "../../refused.ts";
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

async function sendGroup(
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

// Sends one, and marks the card of a bug that came back.
async function handOffGroup(
  group: SortGroup,
  on: { store: KobbleStore; project: string; cards: () => Cards },
): Promise<HandedOff> {
  if (group.ticket?.number === null && group.card === null)
    throw new Refused(
      "It is not on the board yet. Try again once the board answers.",
    );
  const handed = await sendGroup(group, on);
  const number = Number(handed.to?.slice(1));
  // The card is there already: a label that cannot be set undoes nothing.
  if (group.recurs?.length && number)
    await on
      .cards()
      .addLabels?.(number, [RECURRING_LABEL])
      .catch(() => undefined);
  return handed;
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

// One after the other, as each makes a card and changes the list. `done`
// takes them off the page together when the run ends; one that fails stays
// and says why, and the first failure is thrown once all were tried.
export async function handOffGroups<Done>(
  groups: readonly SortGroup[],
  on: { store: KobbleStore; project: string; cards: () => Cards },
  finish: {
    done: (group: SortGroup, handed: HandedOff) => Done;
    failed: (group: SortGroup, why: string) => void;
  },
): Promise<Done[]> {
  const handed: [SortGroup, HandedOff][] = [];
  const failures: unknown[] = [];
  for (const group of groups)
    try {
      handed.push([group, await handOffGroup(group, on)]);
    } catch (error) {
      failures.push(error);
      finish.failed(
        group,
        error instanceof Error ? error.message : String(error),
      );
    }
  const done = handed.map(([group, one]) => finish.done(group, one));
  if (failures.length > 0) throw failures[0];
  return done;
}
