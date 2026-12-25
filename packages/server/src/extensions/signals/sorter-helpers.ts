// What the sorter does with the things on the page, apart from the run
// itself (sorter.ts): which are still open, what a person did while Sieve
// read, what was dismissed, and work done a few at a time.

import type { KobbleStore } from "@software-factory/core";

import type { Words } from "./describe.ts";
import { type SortGroup, type SortInput, type Sorting } from "./sort.ts";

// The ids of the signals still new.
export function freshOf(store: KobbleStore | null): Set<string> {
  return new Set(
    (store?.all("signals") ?? [])
      .filter((one) => one.status === "new")
      .map((one) => one.id),
  );
}

// The things as they stand now: only the signals still new, and only the
// things with one left.
export function stillOpen(sorting: Sorting, fresh: Set<string>): SortGroup[] {
  return sorting.groups
    .map((group) => ({
      ...group,
      signals: group.signals.filter((id) => fresh.has(id)),
    }))
    .filter((group) => group.signals.length > 0);
}

// What a person did while Sieve read is kept: a thing done is gone (and
// in Done), and a try-out that began or ended meanwhile, or a ticket written
// meanwhile, stays with its thing. The new things stay.
export function keptOf(
  planned: SortGroup[],
  made: SortGroup[],
  current: SortGroup[],
): SortGroup[] {
  const added = new Set(made.map((one) => one.id));
  const now = new Map(current.map((one) => [one.id, one]));
  return planned
    .filter((one) => added.has(one.id) || now.has(one.id))
    .map((one) => {
      const there = now.get(one.id);
      return there && !added.has(one.id)
        ? {
            ...one,
            tryOut: there.tryOut,
            ...(there.ticket ? { ticket: there.ticket } : {}),
          }
        : one;
    });
}

// A thing with the words Sieve wrote for it from its evidence. The type
// decides the way on, so a thing that stops being a bug has no open card to
// join.
export function withWords(group: SortGroup, words: Words): SortGroup {
  const kind = words.type === "bug" ? "handoff" : "explore";
  const changed = kind !== group.kind;
  return {
    ...group,
    ...words,
    kind,
    ...(changed ? { card: kind === "handoff" ? group.card : null } : {}),
  };
}

// What the team dismissed before, the last first, with when.
export function dismissedOf(sorting: Sorting): SortInput["dismissed"] {
  return sorting.done
    .filter((one) => one.did === "dismissed" && one.at)
    .map((one) => ({ title: one.title, at: one.at ?? "" }))
    .reverse();
}
