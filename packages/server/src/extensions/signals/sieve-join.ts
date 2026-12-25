// What Sieve may not simply do to a ticket: a change to a person's one is
// only suggested (Yes or No), and tickets one change answers are joined into
// one.

import { Refused } from "../../refused.ts";
import { groupOf, type SieveDeps, touched } from "./sieve-deps.ts";
import type { SortGroup } from "./sorter-helpers.ts";

// A change Sieve suggests to a ticket a person worked on; a person answers
// Yes or No.
function suggest(
  group: SortGroup,
  proposal: {
    act: "rename" | "merge";
    with: string | null;
    title: string | null;
  },
): SortGroup {
  const had = group.proposals.some(
    (one) =>
      one.act === proposal.act &&
      one.with === proposal.with &&
      one.title === proposal.title,
  );
  if (had) return group;
  const most = Math.max(
    0,
    ...group.proposals.map((one) => Number(one.id.slice(2))),
  );
  const why =
    proposal.act === "merge"
      ? "One change would answer both."
      : "It says it better.";
  return {
    ...group,
    proposals: [
      ...group.proposals,
      { id: `P-${String(most + 1)}`, signals: [], why, ...proposal },
    ],
  };
}

// A person's ticket keeps its words: only signals are added, and a new
// title is a suggestion.
export function kept(before: SortGroup, next: SortGroup): SortGroup {
  if (!touched(before)) return next;
  if (next.detail !== before.detail || next.topic !== before.topic)
    throw new Refused(
      `A person has worked on ${before.id}: give only the signals to add, or a better title to suggest.`,
    );
  if (next.title === before.title) return next;
  // Its words did not change, so there is no version before.
  return suggest(
    { ...next, title: before.title, before: before.before },
    { act: "rename", with: null, title: next.title },
  );
}

// Tickets joined into this one: their signals move onto it, and an issue of
// theirs on the board is closed. Where a person worked on either, it is only
// suggested.
export function joining(deps: SieveDeps, next: SortGroup, ids: string[]) {
  const gone = [...new Set(ids)].map((id) => {
    if (id === next.id) throw new Refused("A ticket cannot join itself.");
    return groupOf(deps.store, id);
  });
  let ticket = next;
  const joined: SortGroup[] = [];
  for (const one of gone)
    if (touched(one) || touched(next))
      ticket = suggest(ticket, { act: "merge", with: one.id, title: null });
    else joined.push(one);
  ticket = {
    ...ticket,
    signals: [
      ...new Set([...ticket.signals, ...joined.flatMap((one) => one.signals)]),
    ],
  };
  const closing = joined.flatMap(({ ticket: theirs }) =>
    theirs?.number && !theirs.borrowed
      ? [{ number: theirs.number, into: next.id }]
      : [],
  );
  return { ticket, closing, ids: new Set(joined.map((one) => one.id)) };
}
