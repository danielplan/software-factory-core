// A clear bug goes to the factory by itself once its try-out has seen it,
// unless a person has had a hand in it. The rule is code, so a project's own
// files for Sieve cannot loosen it, and Sieve has no tool for it.

import type { KobbleStore } from "@software-factory/core";

import {
  AUTO_FIX_LABEL,
  type Cards,
  RECURRING_LABEL,
} from "../../cards/cards.ts";
import { Refused } from "../../refused.ts";
import { touched } from "./sieve-deps.ts";
import type { Sorting, SortGroup } from "./sorter-helpers.ts";

// Why a clear bug does not go yet, as the page says it.
export type Waits =
  | "takenBack"
  | "edited"
  | "next"
  | "about"
  | "notOnBoard"
  | "notTried"
  | "untried"
  | "notSeen";

// What a ticket still waits for: null when it goes now, undefined when it is
// no clear bug (those only a person sends).
export function waitsFor(
  group: SortGroup,
  next: readonly string[],
): Waits | null | undefined {
  if (group.type !== "bug" || group.way !== "clear" || !group.agreed)
    return undefined;
  const reasons: [Waits, boolean][] = [
    ["takenBack", group.takenBack === true],
    // In Next by a person's hand, not only by Sieve's suggestion.
    ["next", next.includes(group.id) && touched(group)],
    ["edited", touched(group)],
    ["about", group.card !== null || group.exploration !== null],
    ["notOnBoard", !group.ticket?.number],
    ["notTried", group.tryOut === null],
    [
      "untried",
      group.tryOut?.state === "waiting" || group.tryOut?.state === "running",
    ],
    ["notSeen", group.tryOut?.state !== "seen"],
  ];
  return reasons.find(([, holds]) => holds)?.[0] ?? null;
}

// Each ticket as the page is told it, with what a clear one waits for.
export const withWaits = <Group extends SortGroup>(
  groups: readonly Group[],
  next: readonly string[] = [],
) =>
  groups.map((one) => {
    const waits = waitsFor(one, next);
    return waits === undefined ? one : { ...one, waits };
  });

type Going = {
  store: KobbleStore;
  cards: () => Cards;
  handOff: (id: string) => Promise<{ id: string | null }>;
};

// Sends it, labels its card, and keeps it so it can be taken back.
export async function goByItself(id: string, on: Going): Promise<boolean> {
  const sorting = on.store.sorting();
  const group = sorting.groups.find((one) => one.id === id);
  if (!group || waitsFor(group, sorting.next ?? []) !== null) return false;
  const number = group.ticket?.number;
  const done = await on.handOff(id);
  if (!number || done.id === null) return false;
  await on
    .cards()
    .addLabels?.(number, [
      AUTO_FIX_LABEL,
      ...(group.recurs?.length ? [RECURRING_LABEL] : []),
    ]);
  const now = on.store.sorting();
  on.store.saveSorting({
    ...now,
    done: now.done.map((one) =>
      one.id === done.id && one.title === group.title
        ? { ...one, at: new Date().toISOString(), auto: group.agreed, group }
        : one,
    ),
  });
  return true;
}

const numberOf = (id: string | null): number => Number(id?.slice(1));

// Back to Signals, while no one has started on its card: it does not go by
// itself again.
export async function takeBack(
  at: string,
  on: { store: KobbleStore; cards: () => Cards },
): Promise<void> {
  const entry = on.store
    .sorting()
    .done.find((one) => one.at === at && one.auto && one.group);
  if (!entry?.group) throw new Refused("There is nothing to take back.");
  const number = numberOf(entry.id);
  const cards = on.cards();
  const { stage } = await cards.show(number);
  if (stage !== "todo" && stage !== "backlog")
    throw new Refused(
      `#${String(number)} is being worked on already: stop it on the Factory page first.`,
    );
  await cards.move(number, "backlog");
  await cards.removeLabels?.(number, [AUTO_FIX_LABEL]);
  restore(on.store, entry.group, entry);
}

function restore(
  store: KobbleStore,
  group: SortGroup,
  entry: Sorting["done"][number],
): void {
  for (const id of group.signals) {
    const signal = store.get("signals", id);
    if (signal) store.put("signals", { ...signal, status: "new", to: null });
  }
  const now = store.sorting();
  store.saveSorting({
    ...now,
    groups: [...now.groups, { ...group, takenBack: true }],
    done: now.done.filter((one) => one !== entry && one.at !== entry.at),
  });
}
