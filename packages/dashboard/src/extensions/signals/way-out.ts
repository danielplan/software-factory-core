// How a ticket leaves Signals, as its one button says it: a clear one is
// handed off, an easy one is a yes, an open one is explored. A ticket from
// before Sieve said the way goes by its type: a bug is handed off.

import type { SortGroup } from "@/api/schemas/signals";

export type Way = "clear" | "easy" | "open";

export const wayOf = (group: Pick<SortGroup, "way" | "type">): Way =>
  group.way ?? (group.type === "bug" ? "clear" : "open");
