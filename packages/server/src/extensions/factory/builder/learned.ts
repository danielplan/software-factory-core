// The design rules a card's run learned: the record-learnings skill writes
// each as a "Learned: <rule>" line in the card's run file, and the card in
// Review says them (hand-over.ts).

import { readFileSync } from "node:fs";

import { runFilesOf } from "./run-folder.ts";

const LINE = /^[ \t]*(?:[-*][ \t]+)?Learned:[ \t]*(\S.*)$/gm;

export function learnedIn(copy: string, card: number): string[] {
  // The factory's own files are not among them: their words are not the
  // team's.
  const rules = runFilesOf(copy, card).flatMap((file) =>
    [...readFileSync(file, "utf8").matchAll(LINE)].map((found) =>
      (found[1] ?? "").trim(),
    ),
  );
  return [...new Set(rules)];
}
