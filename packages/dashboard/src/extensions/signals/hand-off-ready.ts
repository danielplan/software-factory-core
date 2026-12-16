// Which signals can be handed off, and Hand off N bugs: only a bug is handed
// off (everything else is explored first), and not while Bolt is still
// planning it; Hand off N bugs sends those, one after the other, each as its
// own Hand off.

import type { SortGroup } from "@/api/schemas/signals";

export function canHandOff(group: SortGroup, planning: boolean): boolean {
  return group.type === "bug" && !planning;
}

// The bugs among the signals that can be handed off now, in their order.
export function bugsOf(
  groups: readonly SortGroup[],
  planning: readonly string[],
): SortGroup[] {
  return groups.filter((group) =>
    canHandOff(group, planning.includes(group.id)),
  );
}

// One at a time: each Hand off makes a card and changes the list, so they
// never run side by side. The first one that fails stops the rest.
export async function handOffAll(
  ids: readonly string[],
  handOff: (id: string) => Promise<unknown>,
): Promise<void> {
  for (const id of ids) await handOff(id);
}
