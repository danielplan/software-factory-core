// Hand off one of Sieve's things (a bug): the signals added to the open card
// it is the same as (the issues among them moved into it), or the oldest issue
// in it moved to To do (no new card), or a new card in To do; with Bolt's plan
// as its agreed plan, and what Sieve saw when it tried the bug out.

import type { KobbleStore } from "@software-factory/core";

import type { Cards } from "../../cards/cards.ts";
import { addToCard, fixSignals, handOffToIssue } from "./actions.ts";
import { issuesOf } from "./issue-acts.ts";
import { planText } from "./fix-plan.ts";
import type { SortGroup } from "./sort.ts";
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
  const more = tryOutCardText(group, {
    store,
    project: on.project,
    link: cards().pictureLink,
  });
  const issues = issuesOf(
    group.signals.flatMap((one) => store.get("signals", one) ?? []),
  );
  if (group.card !== null) {
    await addToCard(store, group.signals, cards, group.card, more);
    return {
      did: issues.length > 0 ? "moved" : "added",
      to: `#${String(group.card)}`,
    };
  }
  const plan = group.plan;
  if (issues.length > 0) {
    const { card } = await handOffToIssue(
      store,
      group.signals,
      cards,
      plan ? planText(plan) : null,
      more,
    );
    return { did: "card", to: `#${String(card)}` };
  }
  const [first] = await fixSignals(
    store,
    group.signals,
    cards,
    plan ? { title: plan.title, text: planText(plan) } : null,
    more,
  );
  return { did: "card", to: first?.to ?? null };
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
