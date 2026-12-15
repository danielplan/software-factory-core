// What the situation row on a prototype shows: which situations it offers,
// whether it is there at all, and the state this prototype is in. A
// situation reaches the page one of two ways: the page reads the made-up
// world (the factory knows when one did), or it reads `?state=` in its
// address (the states its maker named). A situation neither handles would
// change nothing on the page, so it is not offered.

import type { ExplorationPage, VersionRun } from "@/api/client";

type Situations = ExplorationPage["situations"];
type Offer = Situations["names"];

// The situations this prototype handles. A prototype with its own demo is
// started again from the situation; one that reads the world follows any of
// them. One that reads only `?state=` handles the ones it names as states,
// and the first, the page's own start (no `?state=`).
export function offered(
  situations: Situations,
  states: readonly string[] = [],
): Offer {
  if (situations.kind === "own" || situations.reads) return situations.names;
  return situations.names.filter(
    (one, at) => at === 0 || states.includes(one.key),
  );
}

// One situation is no choice.
export function switchShown(
  situations: Situations,
  states: readonly string[] = [],
): boolean {
  return offered(situations, states).length > 1;
}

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

// The states that are not situations: what the data row still has to offer.
export function otherStates(
  situations: Situations,
  states: readonly string[],
): string[] {
  const named = new Set(situations.names.map(({ key }) => key));
  return states.filter((state) => !named.has(state));
}

// The state to ask the page for in its address (`?state=`): the one picked
// in the data row, else the situation the prototype is in when the page
// names it as a state. "" is the page as it opens.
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
