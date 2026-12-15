// What the state row on a prototype shows: whether it is there at all (every
// product has states, once there is a choice) and the state this prototype
// is in.

import type { ExplorationPage, VersionRun } from "@/api/client";

// One state is no choice.
export function switchShown(
  situations: ExplorationPage["situations"],
): boolean {
  return situations.names.length > 1;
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
