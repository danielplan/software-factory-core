// Ship: the release made with exactly what the page showed (coming.ts). A
// code that still says the last release's version is raised first, and the
// tag goes on what that merged; else on the commit the page showed.

import { Refused } from "../../refused.ts";
import type { Coming, MainState } from "./coming.ts";
import { bodyOf } from "./notes.ts";
import { checkNumber } from "./numbers.ts";
import type { Releases } from "./product-releases.ts";

export type Wanted = { number: string; seen: string };

export async function makeRelease(
  releases: Releases,
  main: MainState,
  coming: Coming,
  wanted: Wanted,
  tellRaising: (number: string | null) => void,
): Promise<string> {
  const { state, tags, keeps } = main;
  if (state.merged.length === 0 || !coming.notes)
    throw new Refused(nothingFor(state.last));
  const number = checkNumber(wanted.number, state.last, tags, state.declared);
  if (wanted.seen !== coming.seen || number !== coming.next)
    throw new Refused(
      "This changed since you looked. Here is what would ship now: have a look, then ship it.",
    );
  const commit =
    keeps === null
      ? (state.head ?? undefined)
      : await raiseVersion(releases, number, keeps, tellRaising);
  await releases.make(
    number,
    coming.why,
    bodyOf(coming.notes, state.merged),
    commit,
  );
  return number;
}

// Raises the code's version to the number (releases.raise), the page told
// while it goes through. When that cannot be done, the release is refused
// and nothing is tagged.
async function raiseVersion(
  releases: Releases,
  number: string,
  was: string,
  tellRaising: (number: string | null) => void,
): Promise<string> {
  tellRaising(number);
  try {
    return await releases.raise(number);
  } catch (error) {
    const why = error instanceof Error ? error.message.trim() : "";
    const reason = why ? ` Raising it here did not work: ${why}` : "";
    throw new Refused(
      `The code still says ${was}. Raise CORE_VERSION to ${number} first.${reason}`,
    );
  } finally {
    tellRaising(null);
  }
}

export function nothingFor(last: string | null): string {
  return last
    ? `Nothing was merged since ${last}, so there is nothing to release.`
    : "Nothing was merged yet, so there is nothing to release.";
}
