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
// in Done), and a try-out that began or ended meanwhile stays with its
// thing. The new things stay.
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
        ? { ...one, tryOut: there.tryOut }
        : one;
    });
}

// A thing with the words Sieve wrote for it from its evidence. The type
// decides the way on, so a thing that stops being a bug has no plan and no
// open card to join, and one that becomes a bug has its plan made next.
export function withWords(group: SortGroup, words: Words): SortGroup {
  const kind = words.type === "bug" ? "handoff" : "explore";
  const changed = kind !== group.kind;
  return {
    ...group,
    ...words,
    kind,
    ...(changed
      ? { plan: null, card: kind === "handoff" ? group.card : null }
      : {}),
  };
}

// What the team dismissed before, the last first, with when.
export function dismissedOf(sorting: Sorting): SortInput["dismissed"] {
  return sorting.done
    .filter((one) => one.did === "dismissed" && one.at)
    .map((one) => ({ title: one.title, at: one.at ?? "" }))
    .reverse();
}

// Each of the items, at most `size` at once.
export async function inBatches<T>(
  items: T[],
  size: number,
  each: (item: T) => Promise<void>,
): Promise<void> {
  for (let at = 0; at < items.length; at += size)
    await Promise.all(items.slice(at, at + size).map(each));
}
