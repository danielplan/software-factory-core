// Where the Factory page reads its board: a new address reads it again, and
// the last board stays while the next comes in.

import type { WorkView } from "@/api/schemas/work";

export const BOARD_PATH = "/api/kobble/factory?";

// A new one after each board reading, and for what the stream tells without
// one: each step of a merge, and a card that starts or stops asking.
export function boardAddress(work: WorkView | null | undefined): string {
  const merges = (work?.cards ?? []).flatMap(({ number, merging }) =>
    merging
      ? [
          [number, merging.phase, merging.files, merging.after, merging.resolve]
            .map((part) => String(part ?? ""))
            .join("."),
        ]
      : [],
  );
  const asking = (work?.asking ?? []).map((one) => String(one.number));
  const parts = [`${BOARD_PATH}read=${work?.read ?? ""}`];
  if (merges.length > 0) parts.push(`merging=${merges.join(",")}`);
  if (asking.length > 0) parts.push(`asking=${asking.join(",")}`);
  return parts.join("&");
}
