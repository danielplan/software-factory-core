// What Sieve's tools work on, and what they share.

import type {
  Exploration,
  KobbleSignal,
  KobbleStore,
} from "@software-factory/core";

import type { SignalsPlug } from "../../plugs/signals.ts";
import { Refused } from "../../refused.ts";
import type { SortGroup } from "./sort.ts";

export type SieveCard = {
  number: number;
  title: string;
  stage: string | null;
  closed: boolean;
};

export type SieveDeps = {
  store: KobbleStore;
  // The product's folder, and its factory/ folder.
  project: string;
  factory: string;
  cards: () => SieveCard[];
  explorations: () => Pick<Exploration, "id" | "title" | "status">[];
  report: SignalsPlug["report"];
  // The changes that say "clearly" what was released: the product's history.
  history: (words: string) => Promise<string>;
  // Whether a new ticket is to be written to the board.
  board: boolean;
  // Something was saved: the page and the board follow.
  saved: () => void;
  // What Sieve is doing now, in a few words.
  doing: (words: string) => void;
  // Somebody pressed Stop.
  stopped: () => boolean;
};

export function signalOf(store: KobbleStore, id: string): KobbleSignal {
  const signal = store.get("signals", id);
  if (!signal) throw new Refused(`There is no signal ${id}.`);
  return signal;
}

export function groupOf(store: KobbleStore, id: string): SortGroup {
  const group = store.sorting().groups.find((one) => one.id === id);
  if (!group) throw new Refused(`There is no ticket ${id}.`);
  return group;
}

// A person edited it, or answered for it: Sieve only adds signals to it.
export const touched = (group: SortGroup): boolean =>
  group.moved || group.ticket?.theirs === true;

// Saves the tickets, and marks the signals as gone through.
export function save(
  deps: SieveDeps,
  groups: SortGroup[],
  placed: string[],
): void {
  const sorting = deps.store.sorting();
  deps.store.saveSorting({
    ...sorting,
    at: new Date().toISOString(),
    sorted: [...new Set([...sorting.sorted, ...placed])],
    groups,
  });
  deps.saved();
}

// The tickets without these signals. A ticket left empty goes, unless it is
// on the board or a person's: those are joined by writing to them.
export function without(
  groups: SortGroup[],
  signals: ReadonlySet<string>,
): SortGroup[] {
  return groups.flatMap((group) => {
    const left = group.signals.filter((id) => !signals.has(id));
    if (left.length === group.signals.length) return [group];
    if (touched(group))
      throw new Refused(
        `A person has worked on ${group.id}: its signals stay on it. You can only add to it.`,
      );
    if (left.length > 0) return [{ ...group, signals: left }];
    if (group.ticket?.number)
      throw new Refused(
        `${group.id} is on the board and would be left empty. Add the other signals to it instead.`,
      );
    return [];
  });
}
