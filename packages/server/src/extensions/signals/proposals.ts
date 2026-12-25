// What Sieve proposes for a thing (merge it with another, split it, give it
// another name) changes nothing until the team says Yes; No only takes the
// proposal away. Here is what Yes does to the things on the page.

import type { KobbleStore } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import type { SortGroup } from "./sorter-helpers.ts";
import { WAITING } from "./tickets.ts";

type Groups = ReturnType<KobbleStore["sorting"]>["groups"];
type Group = Groups[number];
type Proposal = Group["proposals"][number];

// A thing the team changed: it is another thing now, and the proposal just answered is gone.
function changed(group: Group, over: Partial<Group>, rest: Proposal[]): Group {
  return { ...group, ...over, proposals: rest, moved: true };
}

function nextId(groups: Groups): string {
  const most = Math.max(0, ...groups.map((one) => Number(one.id.slice(2))));
  return `G-${String(most + 1)}`;
}

function merged(
  groups: Groups,
  group: Group,
  proposal: Proposal,
  rest: Proposal[],
): Groups {
  const other = groups.find((one) => one.id === proposal.with);
  if (!other) throw new Refused(`There is no thing “${proposal.with ?? ""}”.`);
  const signals = [...new Set([...group.signals, ...other.signals])];
  return groups
    .filter((one) => one.id !== other.id)
    .map((one) =>
      one.id === group.id ? changed(one, { signals }, rest) : one,
    );
}

function split(
  groups: Groups,
  group: Group,
  proposal: Proposal,
  rest: Proposal[],
): Groups {
  const leaving = group.signals.filter((id) => proposal.signals.includes(id));
  if (leaving.length === 0 || leaving.length === group.signals.length)
    throw new Refused("That split would leave one of the two things empty.");
  const staying = group.signals.filter((id) => !leaving.includes(id));
  const apart: Group = {
    ...group,
    id: nextId(groups),
    title: proposal.title ?? group.title,
    signals: leaving,
    proposals: [],
    moved: true,
    fresh: [],
    // A ticket of its own.
    ...(group.ticket ? { ticket: WAITING } : {}),
  };
  return groups.flatMap((one) =>
    one.id === group.id
      ? [changed(one, { signals: staying }, rest), apart]
      : [one],
  );
}

// The things after the team's answer to one proposal of one thing.
export function answered(
  groups: Groups,
  groupId: string,
  proposalId: string,
  yes: boolean,
): Groups {
  const group = groups.find((one) => one.id === groupId);
  const proposal = group?.proposals.find((one) => one.id === proposalId);
  if (!group || !proposal)
    throw new Refused(`There is no proposal “${proposalId}” on ${groupId}.`);
  const rest = group.proposals.filter((one) => one.id !== proposalId);
  if (!yes)
    return groups.map((one) =>
      one.id === group.id ? { ...one, proposals: rest } : one,
    );
  if (proposal.act === "merge") return merged(groups, group, proposal, rest);
  if (proposal.act === "split") return split(groups, group, proposal, rest);
  const title = proposal.title ?? group.title;
  return groups.map((one) =>
    one.id === group.id ? changed(one, { title }, rest) : one,
  );
}

// The tickets a merge took away: their issues are closed as moved into the
// one that stayed.
export function closeJoined(
  store: KobbleStore,
  before: SortGroup[],
  into: string,
): void {
  const sorting = store.sorting();
  const there = new Set(sorting.groups.map((one) => one.id));
  const closing = before.flatMap(({ id, ticket }) =>
    !there.has(id) && ticket?.number && !ticket.borrowed
      ? [{ number: ticket.number, into }]
      : [],
  );
  if (closing.length)
    store.saveSorting({
      ...sorting,
      closing: [...(sorting.closing ?? []), ...closing],
    });
}
