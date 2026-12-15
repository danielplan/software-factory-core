// A feature check that could only look at part of a card (the card needs a
// signed-in account or a live AI service and the copy has no stand-in for
// it) says so in the run file's Result, under a heading "Feature check
// limited": why, and what it could not try. The card then waits for the
// owner in Review instead of merging on green, because what no one tried is
// the owner's to try (the `check-feature` skill).

import { runTexts, sectionAfter } from "./run-sections.ts";

const HEADING = /^#{2,4}\s+Feature check limited\s*$/im;

// What the run file's limited-check section says (its reason and its list of
// untried parts), or null when the check was not limited.
export function limitedCheckOf(copy: string, card: number): string | null {
  for (const text of runTexts(copy, card)) {
    const section = sectionAfter(text, HEADING);
    if (section === null) continue;
    return section === "" ? "It does not say what was left." : section;
  }
  return null;
}
