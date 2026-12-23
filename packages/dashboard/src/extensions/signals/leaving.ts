// Which signals just went, handed off or dismissed: gone from the list and
// new in Done. The page shows them a moment longer, sliding away. (Explored
// ones slid at the click.)

import type { SortDone, SortGroup } from "@/api/schemas/signals";

const keyOf = (one: SortDone) => `${one.did}|${one.id ?? ""}|${one.title}`;

export function justGone(
  before: { groups: readonly SortGroup[]; done: readonly SortDone[] },
  now: { groups: readonly SortGroup[]; done: readonly SortDone[] },
): SortGroup[] {
  const old = new Set(before.done.map(keyOf));
  const went = new Set(
    now.done
      .filter((one) => one.did !== "exploration" && !old.has(keyOf(one)))
      .map((one) => one.title),
  );
  const stays = new Set(now.groups.map((one) => one.id));
  return before.groups.filter(
    (group) => !stays.has(group.id) && went.has(group.title),
  );
}

// The list with the ones going put back where they were.
export function withGone(
  groups: readonly SortGroup[],
  gone: readonly { group: SortGroup; at: number }[],
): SortGroup[] {
  const shown = [...groups];
  for (const one of [...gone].sort((a, b) => a.at - b.at))
    shown.splice(one.at, 0, one.group);
  return shown;
}
