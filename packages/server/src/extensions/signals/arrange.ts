// What a person does with the tickets on the page, beside handing off,
// exploring and dismissing them: edit one, plan it next or not, drag it into
// another group or order, move a signal to another ticket or back to
// waiting, and put back what was put away or dismissed. A ticket a person
// edited or planned next is theirs: Sieve only adds to it after that.

import type { KobbleStore } from "@software-factory/core";

import type { Cards } from "../../cards/cards.ts";
import { Refused } from "../../refused.ts";
import { issuesOf } from "./issue-acts.ts";
import type { SortGroup, Sorting } from "./sorter-helpers.ts";
import { WAITING } from "./tickets.ts";

function groupIn(sorting: Sorting, id: string): SortGroup {
  const group = sorting.groups.find((one) => one.id === id);
  if (!group) throw new Refused(`There is no ticket “${id}”.`);
  return group;
}

const without = (ids: string[] | undefined, id: string): string[] =>
  (ids ?? []).filter((one) => one !== id);

export type Edit = { title?: string; detail?: string; topic?: string | null };

// Which words a person changed, kept until the ticket's issue has them.
function editedTicket(group: SortGroup, title: string, detail: string) {
  const { ticket } = group;
  if (!ticket) return {};
  const edited = [
    ...new Set([
      ...(ticket.edited ?? []),
      ...(title === group.title ? [] : (["title"] as const)),
      ...(detail === group.detail ? [] : (["text"] as const)),
    ]),
  ];
  return edited.length > 0 ? { ticket: { ...ticket, edited } } : {};
}

export function editTicket(store: KobbleStore, id: string, edit: Edit): void {
  const sorting = store.sorting();
  const group = groupIn(sorting, id);
  const title = edit.title?.trim() ?? group.title;
  if (!title) throw new Refused("A ticket needs a title.");
  const detail = edit.detail?.trim() ?? group.detail;
  const topic = edit.topic === undefined ? group.topic : edit.topic?.trim();
  const next = {
    ...group,
    title,
    detail,
    about: detail.split("\n\n")[0] ?? "",
    topic: topic || null,
    moved: true,
    ...editedTicket(group, title, detail),
  };
  store.saveSorting({
    ...sorting,
    groups: sorting.groups.map((one) => (one.id === id ? next : one)),
  });
}

// Where a ticket is put: into Next or a group, before another one (none:
// at the end).
export type Place = {
  next: boolean;
  topic?: string | null;
  before: string | null;
};

function put<T>(list: T[], item: T, before: T | null | undefined): T[] {
  const at =
    before === null || before === undefined ? -1 : list.indexOf(before);
  return at === -1
    ? [...list, item]
    : [...list.slice(0, at), item, ...list.slice(at)];
}

export function placeTicket(
  store: KobbleStore,
  id: string,
  place: Place,
): void {
  const sorting = store.sorting();
  const group = groupIn(sorting, id);
  const rest = without(sorting.next, id);
  const { nextWhy, ...kept } = group;
  if (place.next) {
    store.saveSorting({
      ...sorting,
      next: put(rest, id, place.before),
      groups: sorting.groups.map((one) =>
        one.id === id
          ? { ...kept, ...(nextWhy ? { nextWhy } : {}), moved: true }
          : one,
      ),
    });
    return;
  }
  // Out of Next, or into another group or order: the person's choice.
  const topic = place.topic === undefined ? group.topic : place.topic;
  const moved = { ...kept, topic, moved: true };
  const others = sorting.groups.filter((one) => one.id !== id);
  const before = others.find((one) => one.id === place.before);
  store.saveSorting({
    ...sorting,
    next: rest,
    groups: put(others, moved, before ?? null),
  });
}

// The tickets with the signal taken from `from` and put onto `target`; an
// emptied one goes.
function moved(
  groups: SortGroup[],
  signal: string,
  from: SortGroup | undefined,
  target: SortGroup | null,
): SortGroup[] {
  return groups.flatMap((one) => {
    if (one.id === from?.id) {
      const left = without(one.signals, signal);
      return left.length ? [{ ...one, signals: left, moved: true }] : [];
    }
    if (one.id === target?.id)
      return [{ ...one, signals: [...one.signals, signal], moved: true }];
    return [one];
  });
}

// What "What went where" says of the signal now.
function toldNow(
  last: Sorting["last"],
  signal: string,
  target: SortGroup | null,
): Sorting["last"] {
  return last?.map((one) =>
    one.signal === signal
      ? {
          ...one,
          how: target ? ("added" as const) : ("away" as const),
          title: target?.title ?? "",
          ticket: target?.id ?? null,
        }
      : one,
  );
}

// A signal dealt with is new again.
function revive(store: KobbleStore, id: string): void {
  const found = store.get("signals", id);
  if (!found) throw new Refused(`There is no signal “${id}”.`);
  if (found.status === "new") return;
  const next = { ...found, status: "new" as const };
  delete next.putAway;
  store.put("signals", next);
}

// The issue of a ticket a move emptied, waiting to be closed as moved into
// the other one.
function closingAfter(
  sorting: Sorting,
  emptied: SortGroup | undefined,
  target: SortGroup | null,
): Sorting["closing"] {
  const { number, borrowed } = emptied?.ticket ?? {};
  if (!number || borrowed || !target) return sorting.closing;
  return [...(sorting.closing ?? []), { number, into: target.id }];
}

// A signal onto another ticket, or (to: null) back to waiting. A ticket
// left with none goes, and its issue is closed as moved.
export function moveSignal(
  store: KobbleStore,
  signal: string,
  to: string | null,
): void {
  const sorting = store.sorting();
  const from = sorting.groups.find((one) => one.signals.includes(signal));
  const target = to === null ? null : groupIn(sorting, to);
  if (from && from.id === target?.id) return;
  revive(store, signal);
  const emptied = from?.signals.length === 1 ? from : undefined;
  store.saveSorting({
    ...sorting,
    groups: moved(sorting.groups, signal, from, target),
    sorted: target
      ? [...new Set([...sorting.sorted, signal])]
      : without(sorting.sorted, signal),
    next: emptied ? without(sorting.next, emptied.id) : sorting.next,
    closing: closingAfter(sorting, emptied, target),
    last: toldNow(sorting.last, signal, target),
  });
}

// A dismissed ticket back, as it was: its signals are new again, and what
// was closed on the board is opened again.
export async function putBack(
  store: KobbleStore,
  at: string,
  cards: (() => Cards) | undefined,
): Promise<void> {
  const entry = store.sorting().done.find((one) => one.at === at);
  const group = entry?.group;
  if (!group) throw new Refused("That cannot be put back.");
  const signals = group.signals.flatMap((id) => store.get("signals", id) ?? []);
  let ticket = group.ticket;
  const reopen = cards?.().reopen;
  const numbers = [
    ...issuesOf(signals).map((one) => one.issue.number),
    ...(ticket?.number ? [ticket.number] : []),
  ];
  if (reopen) for (const number of new Set(numbers)) await reopen(number);
  // A board that cannot reopen gets a new issue.
  else if (ticket && !ticket.borrowed) ticket = WAITING;
  for (const signal of signals)
    store.put("signals", { ...signal, status: "new", to: null });
  const sorting = store.sorting();
  store.saveSorting({
    ...sorting,
    done: sorting.done.filter((one) => one !== entry && one.at !== at),
    groups: [...sorting.groups, { ...group, ...(ticket ? { ticket } : {}) }],
  });
}
