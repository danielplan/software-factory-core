// A feature check that could only look at part of a card (the card needs a
// signed-in account or a live AI service and the copy has no stand-in for
// it) says so in the run file's Result, under a heading "Feature check
// limited": why, and what it could not try. The card then waits for the
// owner in Review instead of merging on green, because what no one tried is
// the owner's to try (the `check-feature` skill).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { runsFolderOf } from "./copy-products.ts";

const HEADING = /^#{2,4}\s+Feature check limited\s*$/im;
const ANY_HEADING = /^#{1,6}\s/m;

// What the run file's limited-check section says (its reason and its list of
// untried parts), or null when the check was not limited.
export function limitedCheckOf(copy: string, card: number): string | null {
  const folder = runsFolderOf(copy);
  if (!existsSync(folder)) return null;
  const prefix = `issue-${String(card)}-`;
  for (const name of readdirSync(folder).sort((a, b) => a.localeCompare(b))) {
    if (!name.startsWith(prefix) || !name.endsWith(".md")) continue;
    const text = readFileSync(join(folder, name), "utf8");
    const start = HEADING.exec(text);
    if (!start) continue;
    const after = text.slice(start.index + start[0].length);
    const end = ANY_HEADING.exec(after);
    const section = (end ? after.slice(0, end.index) : after).trim();
    return section === "" ? "It does not say what was left." : section;
  }
  return null;
}
