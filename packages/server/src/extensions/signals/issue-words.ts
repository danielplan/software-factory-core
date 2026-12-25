// The words of a ticket's issue: whether they are still as Sieve left them,
// and writing a person's edit where Sieve writes nothing (somebody else's
// issue, or a ticket that is a person's now).

import type { Cards } from "../../cards/cards.ts";
import type { SortGroup } from "./sorter-helpers.ts";
import { isGroupLabel, type Written } from "./ticket-text.ts";

// Two texts alike, whatever the board did to their line ends.
const same = (one: string, other: string): boolean =>
  one.replaceAll("\r\n", "\n").trim() === other.replaceAll("\r\n", "\n").trim();

// Whether the issue is not as Sieve left it.
export function changedSince(
  now: { title: string; body: string; labels: string[] },
  wrote: Written,
): boolean {
  return (
    !same(now.title, wrote.title) ||
    !same(now.body, wrote.body) ||
    now.labels.find(isGroupLabel) !== (wrote.group ?? undefined)
  );
}

// Whether a person's edit is still to be written to the issue.
export const editWaits = (ticket: NonNullable<SortGroup["ticket"]>): boolean =>
  !!ticket.edited &&
  ticket.number !== null &&
  (ticket.borrowed || ticket.theirs);

// Only what the person changed; the lines below a ticket's text stay.
export async function writeEdit(cards: Cards, group: SortGroup): Promise<void> {
  const { ticket } = group;
  if (!ticket?.number || !editWaits(ticket) || !cards.rewrite) return;
  const now = await cards.show(ticket.number);
  const below = ticket.borrowed ? -1 : now.body.indexOf("\n---");
  const rest = below === -1 ? "" : `\n${now.body.slice(below)}`;
  await cards.rewrite(
    ticket.number,
    ticket.edited?.includes("title") ? group.title : now.title,
    ticket.edited?.includes("text") ? `${group.detail}${rest}` : now.body,
  );
}
