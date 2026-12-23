// Which signals can be handed off, and Hand off N bugs: only a bug is handed
// off (everything else is explored first), and not while Bolt is still
// planning it; Hand off N bugs sends those (the server hands them off one after
// the other).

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
