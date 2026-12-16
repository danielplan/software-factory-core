import assert from "node:assert/strict";
import { test } from "node:test";

import { mergedSinceOf } from "../src/extensions/factory/builder/main-check.ts";

// What was merged on main after a card was made: the plain look that
// decides whether the build line's check of main needs its AI look.

const SEP = "\x1f";
const END = "\x1e";
const line = (hash: string, subject: string, body = "") =>
  `${hash}${SEP}${subject}${SEP}${body}${END}`;

test("a pull request numbered above the card's, with its card and title", () => {
  const log = [
    line(
      "a1",
      "Merge pull request #646 from danielplan/factory/issue-643",
      "Redraw only what changed",
    ),
    line("a2", "Merge pull request #12 from danielplan/factory/issue-9", "Old"),
  ].join("\n");
  assert.deepEqual(mergedSinceOf(log, 464), [
    {
      hash: "a1",
      pullRequest: 646,
      card: 643,
      title: "Redraw only what changed",
    },
  ]);
});

test("the card's own earlier pull request is not another card's fix", () => {
  const log = line(
    "b1",
    "Merge pull request #500 from o/factory/issue-464",
    "Its own work",
  );
  assert.deepEqual(mergedSinceOf(log, 464), []);
});

test("a pull request from another branch is named by its number alone", () => {
  const log = line(
    "c1",
    "Merge pull request #700 from o/fix-typo",
    "Fix a typo",
  );
  assert.deepEqual(mergedSinceOf(log, 464), [
    { hash: "c1", pullRequest: 700, card: null, title: "Fix a typo" },
  ]);
});

test("a squash merge names its pull request in the title", () => {
  const log = line("d1", "Make the chip say the step (#701)");
  assert.deepEqual(mergedSinceOf(log, 464), [
    {
      hash: "d1",
      pullRequest: 701,
      card: null,
      title: "Make the chip say the step",
    },
  ]);
});

test("commits that name no pull request are not cards", () => {
  assert.deepEqual(mergedSinceOf(line("e1", "Tidy up"), 464), []);
  assert.deepEqual(mergedSinceOf("", 464), []);
});

test("at most the newest few are kept", () => {
  const log = Array.from({ length: 80 }, (_, i) =>
    line(
      `h${String(i)}`,
      `Merge pull request #${String(900 - i)} from o/x`,
      "T",
    ),
  ).join("\n");
  const found = mergedSinceOf(log, 1);
  assert.equal(found.length, 30);
  assert.equal(found[0]?.pullRequest, 900);
});
