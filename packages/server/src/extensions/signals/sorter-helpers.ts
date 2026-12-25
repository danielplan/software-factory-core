// What the sorter does with the things on the page, apart from the run
// itself (sorter.ts): which are still open, and what was dismissed.

import type { KobbleStore } from "@software-factory/core";

// What Sieve made of them, as the store keeps it.
export type Sorting = ReturnType<KobbleStore["sorting"]>;
export type SortGroup = Sorting["groups"][number];

// The ids of the signals still new.
export function freshOf(store: KobbleStore | null): Set<string> {
  return new Set(
    (store?.all("signals") ?? [])
      .filter((one) => one.status === "new")
      .map((one) => one.id),
  );
}

// The things as they stand now: only the signals still new, and only the
// things with one left, or whose signals are on another computer.
export function stillOpen(sorting: Sorting, fresh: Set<string>): SortGroup[] {
  return sorting.groups.flatMap((group) => {
    const signals = group.signals.filter((id) => fresh.has(id));
    const elsewhere = group.signals.length === 0 && group.ticket?.number;
    return signals.length > 0 || elsewhere ? [{ ...group, signals }] : [];
  });
}

// What the team dismissed before, the last first, with when.
export function dismissedOf(sorting: Sorting): { title: string; at: string }[] {
  return sorting.done
    .filter((one) => one.did === "dismissed" && one.at)
    .map((one) => ({ title: one.title, at: one.at ?? "" }))
    .reverse();
}
