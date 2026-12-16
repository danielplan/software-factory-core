// A section of a Markdown page the agents write (the run file, the pull
// request's text): what lies between a heading and the next heading, so the
// factory can read what a step said under it (limited-check.ts,
// not-proven.ts).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { runsFolderOf } from "./copy-products.ts";

const ANY_HEADING = /^#{1,6}\s/m;

// The text under the first heading that matches, trimmed; null when no
// heading matches, an empty string when the heading has nothing under it. A
// heading followed at once by the same heading (a "## Not proven" directly
// above a "### Not proven") is read as one, so the text is under the last.
export function sectionAfter(text: string, heading: RegExp): string | null {
  const start = heading.exec(text);
  if (!start) return null;
  let from = start.index + start[0].length;
  for (;;) {
    const rest = text.slice(from);
    const gap = /^\s*/.exec(rest)?.[0].length ?? 0;
    const again = heading.exec(rest.slice(gap));
    if (again?.index !== 0) break;
    from += gap + again[0].length;
  }
  const after = text.slice(from);
  const end = ANY_HEADING.exec(after);
  return (end ? after.slice(0, end.index) : after).trim();
}

// The text of each run file of a card (`issue-<card>-….md` in the run's
// folder), in name order; none when the copy has none.
export function runTexts(copy: string, card: number): string[] {
  const folder = runsFolderOf(copy);
  if (!existsSync(folder)) return [];
  const prefix = `issue-${String(card)}-`;
  return readdirSync(folder)
    .filter((name) => name.startsWith(prefix) && name.endsWith(".md"))
    .sort((a, b) => a.localeCompare(b))
    .map((name) => readFileSync(join(folder, name), "utf8"));
}
