// What the situation switch on a prototype shows: whether it is there at all
// (only for a product that changes with situations, and with a choice) and
// the situation this prototype is in.

import type { ExplorationPage, VersionRun } from "@/api/client";

// A product that uses no situations has no switch, and one situation is no
// choice.
export function switchShown(
  situations: ExplorationPage["situations"],
): boolean {
  return situations.kind !== null && situations.names.length > 1;
}

// A world is shared by the exploration's prototypes; a prototype with its
// own demo is in the situation it was last switched to (else the first).
export function situationOf(
  situations: ExplorationPage["situations"],
  run: Pick<VersionRun, "situation"> | undefined,
): string | null {
  return situations.kind === "own"
    ? (run?.situation ?? situations.current)
    : situations.current;
}
