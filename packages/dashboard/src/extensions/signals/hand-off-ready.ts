// Which things are ready to hand off (Sieve says their plan is clear, and
// Bolt is not planning them now), and Hand off all: the ready ones, one
// after the other, each as its own Hand off.

import type { SortGroup } from "@/api/schemas/signals";

export function isReady(group: SortGroup, planning: boolean): boolean {
  return group.kind === "handoff" && group.plan !== null && !planning;
}

export function readyOf(
  groups: readonly SortGroup[],
  planning: readonly string[],
): SortGroup[] {
  return groups.filter((group) => isReady(group, planning.includes(group.id)));
}

// One at a time: each Hand off makes a card and changes the list, so they
// never run side by side. The first one that fails stops the rest.
export async function handOffAll(
  ids: readonly string[],
  handOff: (id: string) => Promise<unknown>,
): Promise<void> {
  for (const id of ids) await handOff(id);
}
