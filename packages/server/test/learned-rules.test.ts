import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { learnedIn } from "../src/extensions/factory/builder/learned.ts";
import { reviewMarks } from "../src/extensions/factory/builder/review-cards.ts";
import {
  learnedMark,
  learnedOf,
  markComment,
  stripMarker,
} from "../src/extensions/factory/builder/protocol.ts";

// The design rules a run learned (card 850): the builder writes each as a
// "Learned:" line in the card's run file, the review-ready note carries them
// hidden, and the Factory card says them.

function copyWith(files: Record<string, string>): string {
  const copy = mkdtempSync(join(tmpdir(), "learned-"));
  const runs = join(copy, "factory", "runs");
  mkdirSync(runs, { recursive: true });
  for (const [name, text] of Object.entries(files))
    writeFileSync(join(runs, name), text);
  return copy;
}

test("each Learned line of the card's run files is one rule, said once", () => {
  const copy = copyWith({
    "issue-7-card.md": [
      "# A card",
      "",
      "Learned: a card carries one label, its type",
      "- Learned: a count is a number, never a sentence",
      "The page says what it learned: nothing here.",
      "Learned: a card carries one label, its type",
    ].join("\n"),
    "issue-7-feature-check.md": "Learned: the checker's words are not rules",
    "issue-70-other.md": "Learned: another card's rule",
  });
  assert.deepEqual(learnedIn(copy, 7), [
    "a card carries one label, its type",
    "a count is a number, never a sentence",
  ]);
  assert.deepEqual(learnedIn(copy, 8), []);
});

test("a run file in the project's own runs/ is read while factory/runs/ exists", () => {
  const copy = copyWith({ "issue-7-feature-check.md": "x" });
  mkdirSync(join(copy, "runs"));
  writeFileSync(join(copy, "runs", "issue-7-card.md"), "Learned: a rule");
  assert.deepEqual(learnedIn(copy, 7), ["a rule"]);
});

test("the rules ride on the review-ready note, hidden, and only a card in Review says them", () => {
  const rules = ["Keep a --> b and > as they are"];
  const body = markComment(`Built.\n\n${learnedMark(rules)}`, "review-ready");
  assert.deepEqual(learnedOf(body), rules);
  assert.equal(stripMarker(body), "Built.");
  const card = (number: number, stage: string) => ({
    number,
    stage,
    thread: [{ body }],
  });
  const marks = reviewMarks([card(1, "review"), card(2, "todo")]);
  assert.deepEqual(marks.get(1)?.learned, rules);
  assert.equal(marks.has(2), false);
});
