// A feature check that could only look at part of a card (the card needs a
// signed-in account or a live AI service and the copy has no stand-in for
// it) says so in the run file's Result, under a heading "Feature check
// limited": why, and what it could not try. The card then waits for the
// owner in Review instead of merging on green, because what no one tried is
// the owner's to try (the `check-feature` skill). A check that could not look
// at all (no device, the app will not open) and ended asking for a setup has
// the factory write the section itself, so the card is not stuck for it.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { runsFolderOf } from "./copy-products.ts";
import { runFiles, runTexts, sectionAfter } from "./run-sections.ts";

const HEADING = /^#{2,4}\s+Feature check limited\s*$/im;

// The section the factory writes, between marks of its own, so the next
// check of the card starts without it.
const OPEN = "<!-- software-factory:unchecked -->";
const CLOSE = "<!-- /software-factory:unchecked -->";
const OWN = new RegExp(
  `\\n*### Feature check limited\\n\\n${OPEN}[\\s\\S]*?${CLOSE}\\n?`,
  "g",
);
const LONGEST = 500;

export function noteUnchecked(copy: string, card: number, why: string): void {
  if (limitedCheckOf(copy, card) !== null) return;
  const folder = runsFolderOf(copy);
  mkdirSync(folder, { recursive: true });
  const file =
    runFiles(copy, card).at(-1) ??
    join(folder, `issue-${String(card)}-feature-check.md`);
  const before = runFiles(copy, card).includes(file)
    ? readFileSync(file, "utf8").trimEnd()
    : `# Run: #${String(card)}`;
  const said = why.replace(/\s+/g, " ").trim().slice(0, LONGEST);
  writeFileSync(
    file,
    `${before}\n\n### Feature check limited\n\n${OPEN}\nThe feature check could not look at this: ${said}\nTry it yourself before you merge.\n${CLOSE}\n`,
  );
}

export function forgetUnchecked(copy: string, card: number): void {
  for (const file of runFiles(copy, card)) {
    const text = readFileSync(file, "utf8");
    const without = text.replace(OWN, "\n");
    if (without !== text) writeFileSync(file, without);
  }
}

// What the run file's limited-check section says (its reason and its list of
// untried parts), or null when the check was not limited.
export function limitedCheckOf(copy: string, card: number): string | null {
  for (const text of runTexts(copy, card)) {
    const section = sectionAfter(text, HEADING);
    if (section === null) continue;
    const said = section.replace(OPEN, "").replace(CLOSE, "").trim();
    return said === "" ? "It does not say what was left." : said;
  }
  return null;
}
