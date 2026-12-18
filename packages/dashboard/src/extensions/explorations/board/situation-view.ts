// The situation a prototype is in, and the state to ask its page for. A
// situation reaches the page one of two ways: the page reads the made-up
// world, or it reads `?state=` in its address (the states its maker named).
// Which situations the row offers is state-row.ts.

import type { ExplorationPage, VersionRun } from "@/api/client";

type Situations = ExplorationPage["situations"];

// A world is shared by the exploration's prototypes; a prototype with its
// own demo is in the situation it was last switched to (else the first).
export function situationOf(
  situations: Situations,
  run: Pick<VersionRun, "situation"> | undefined,
): string | null {
  return situations.kind === "own"
    ? (run?.situation ?? situations.current)
    : situations.current;
}

// The state to ask the page for in its address (`?state=`): the one picked,
// else the situation the prototype is in when the page names it as a state.
// "" is the page as it opens.
export function stateOf(
  situations: Situations,
  states: readonly string[],
  picked: string,
  current: string | null,
): string {
  if (picked) return picked;
  if (situations.kind === "own" || current === null) return "";
  return states.includes(current) ? current : "";
}
