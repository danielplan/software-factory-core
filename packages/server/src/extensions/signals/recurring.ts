// A bug is recurring when it was fixed before and somebody saw it again in a
// version that holds that fix. Sieve names the earlier cards; code checks it,
// so a report from an older version never counts.

import { Refused } from "../../refused.ts";
import { releaseOf } from "./sieve-history.ts";
import { type SieveDeps, signalOf } from "./sieve-deps.ts";
import type { SortGroup } from "./sorter-helpers.ts";

const parts = (version: string): number[] =>
  (/\d+(\.\d+)*/.exec(version)?.[0] ?? "").split(".").map(Number);

function atLeast(seen: string, fixed: string): boolean {
  const [a, b] = [parts(seen), parts(fixed)];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference !== 0) return difference > 0;
  }
  return true;
}

export async function checkRecurs(
  deps: SieveDeps,
  asked: { ticket?: string; signals?: string[]; recurs?: number[] },
): Promise<void> {
  if (!asked.recurs?.length) return;
  const before = deps.store
    .sorting()
    .groups.find((one) => one.id === asked.ticket);
  const versions = [
    ...(before?.signals ?? []),
    ...(asked.signals ?? []),
  ].flatMap((id) => signalOf(deps.store, id).version ?? []);
  for (const number of asked.recurs) {
    const card = deps.cards().find((one) => one.number === number);
    if (!card?.closed)
      throw new Refused(`#${String(number)} is no finished card.`);
    const release = await releaseOf(deps.project, number);
    if (release && versions.some((one) => atLeast(one, release))) continue;
    const since = release ? `in ${release}` : "not released yet";
    throw new Refused(
      `Nobody saw it in a version that has the fix of #${String(number)} (${since}): it is not recurring. Leave recurs out; already fixed, it is not clear.`,
    );
  }
}

// What the ticket and the card say of a recurring bug; "" for any other.
export function recurringLine(group: Pick<SortGroup, "recurs">): string {
  const cards = group.recurs ?? [];
  if (cards.length === 0) return "";
  const times = cards.length === 1 ? "once" : `${String(cards.length)} times`;
  const links = cards.map((number) => `#${String(number)}`).join(", ");
  return `Recurring: fixed ${times} before (${links}). Before building, say why the last fix did not hold.`;
}
