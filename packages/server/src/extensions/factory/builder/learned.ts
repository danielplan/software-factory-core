// The design rules a card's run learned: the record-learnings skill writes
// each as a "Learned: <rule>" line in the card's run file, and the card in
// Review says them (hand-over.ts).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { runsFolderOf } from "./copy-products.ts";

const LINE = /^[ \t]*(?:[-*][ \t]+)?Learned:[ \t]*(\S.*)$/gm;

export function learnedIn(copy: string, card: number): string[] {
  const runs = runsFolderOf(copy);
  if (!existsSync(runs)) return [];
  const own = `issue-${String(card)}-`;
  const rules = readdirSync(runs)
    .filter(
      (name) =>
        name.startsWith(own) &&
        name.endsWith(".md") &&
        // What the checker wrote is its own words, not the team's rules.
        name !== `${own}feature-check.md` &&
        name !== `${own}built.md`,
    )
    .sort((a, b) => a.localeCompare(b))
    .flatMap((name) =>
      [...readFileSync(join(runs, name), "utf8").matchAll(LINE)].map((found) =>
        (found[1] ?? "").trim(),
      ),
    );
  return [...new Set(rules)];
}
