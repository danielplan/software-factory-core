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

// Each run file of a card (`issue-<card>-….md` in the run's folder), in
// name order; none when the copy has none.
export function runFiles(copy: string, card: number): string[] {
  const folder = runsFolderOf(copy);
  if (!existsSync(folder)) return [];
  const prefix = `issue-${String(card)}-`;
  return readdirSync(folder)
    .filter((name) => name.startsWith(prefix) && name.endsWith(".md"))
    .sort((a, b) => a.localeCompare(b))
    .map((name) => join(folder, name));
}

export function runTexts(copy: string, card: number): string[] {
  return runFiles(copy, card).map((file) => readFileSync(file, "utf8"));
}

// An item of a numbered list at the start of a line, and a bullet under it.
export const NUMBERED = /^\d+[.)]\s/;
export const SUB_BULLET = /^\s*[-*]\s/;

// The label that opens a bullet ("- **Verdict:** …"), as its first words.
const labelAt = (label: string) =>
  new RegExp(`^\\s*(?:[-*]\\s+)?\\*\\*${label}:?\\*?\\*?`, "i");
const labelIn = (label: string) =>
  new RegExp(`^.*?\\*\\*${label}:?\\*?\\*?:?\\s*`, "i");

// The whole text of a bullet that opens with a label: its first line and
// every line that goes on under it (indented, or wrapped without an indent)
// up to a blank line, the next bullet or the next item. null without it. A
// line that only quotes the label in its words is not the bullet.
export function bulletText(lines: string[], label: string): string | null {
  const own = lines.findIndex((line) => labelAt(label).test(line));
  const at =
    own === -1
      ? lines.findIndex((line) =>
          new RegExp(`\\*\\*${label}:?\\*?\\*?`, "i").test(line),
        )
      : own;
  if (at === -1) return null;
  const first = (lines[at] ?? "").replace(labelIn(label), "");
  const after = lines.slice(at + 1);
  const stop = after.findIndex(
    (line) =>
      line.trim() === "" || SUB_BULLET.test(line) || NUMBERED.test(line),
  );
  const wrapped = stop === -1 ? after : after.slice(0, stop);
  return [first, ...wrapped]
    .map((line) => line.trim())
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
