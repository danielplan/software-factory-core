import assert from "node:assert/strict";
import { test } from "node:test";

import { doubtsSection } from "../src/extensions/factory/builder/copy-products.ts";
import type { CheckResult } from "../src/extensions/factory/builder/check-result.ts";
import { proofOf } from "../src/extensions/factory/builder/not-proven.ts";
import {
  notSeenIn,
  summaryOf,
  unprovenCards,
} from "../src/extensions/factory/builder/not-seen.ts";
import {
  markComment,
  notProvenMark,
  proofMark,
} from "../src/extensions/factory/builder/protocol.ts";
import { checkOf, notProven, proven } from "./check-stage.ts";

// What a card in Review was not seen to do: only the feature check's Proof
// decides, and the board card and the opened card say how much and what.

const message = (body: string) => ({ body });

// One promise not proven, with its short line and how to try it.
const LIVE = proven("The Live tab shows the builder at work.");
const REAL = notProven(
  "The tab follows a real builder through a whole card, step by step, until the pull request opens.",
  "the wiring is right, but a real builder was never started here, so the steps were only the stand-in's.",
  {
    look_at: "The Live tab with a real builder at work.",
    try_it:
      "Start a card in Build, then open the card's Live tab. Watch the steps change.",
  },
);
const PROOF = checkOf([LIVE, REAL]);
const ALL_PROVEN = checkOf([proven("It works.")]);

test("the check gets the builder's doubts to settle, in its prompt", () => {
  assert.equal(doubtsSection([]), "");
  const text = doubtsSection(["The release was never published."]);
  assert.match(text, /1\. The release was never published\./);
  assert.match(text, /doubts: \[1\]/);
  assert.match(text, /`try_it`/);
});

function note(lines: string[], check: CheckResult | null): { body: string } {
  const read = proofOf(check);
  const marks = [
    ...(lines.length > 0 ? [notProvenMark(lines)] : []),
    ...(read ? [proofMark(read)] : []),
  ].join("\n");
  return message(markComment(`Built.\n\n${marks}`, "review-ready"));
}

test("the board card says how many were not seen, of how many, and the first one", () => {
  const seen = notSeenIn([note(["x"], PROOF)]);
  assert.equal(seen.of, 2);
  assert.deepEqual(seen.items, [
    {
      what: "The Live tab with a real builder at work",
      why: "the wiring is right, but a real builder was never started here, so the steps were only the stand-in's.",
      tryIt:
        "Start a card in Build, then open the card's Live tab. Watch the steps change.",
    },
  ]);
  assert.deepEqual(summaryOf(seen), {
    count: 1,
    of: 2,
    line: "The Live tab with a real builder at work",
    answer: seen.answer,
  });
  assert.equal(seen.answer?.kind, "try-first");
});

test("without a short line the promise itself is shown", () => {
  const plain = { ...REAL, look_at: "" };
  const [item] = notSeenIn([note([], checkOf([LIVE, plain]))]).items;
  assert.equal(
    item?.what,
    "The tab follows a real builder through a whole card, step by step, until the pull request opens",
  );
});

test("a card in Review under the older rule follows the new one, from the proof on its note", () => {
  // The builder's doubt rode on the note as its mark; the check proved all.
  const old = note(["I did not open the page."], ALL_PROVEN);
  assert.deepEqual(notSeenIn([old]).items, []);
  assert.equal(summaryOf(notSeenIn([old]))?.count, 0);
  assert.equal(notSeenIn([old]).answer?.kind, "ready");
  // The owner's word that no proof is needed stays something not seen.
  const owner = note(
    ["The owner said no proof is needed: not for this one."],
    ALL_PROVEN,
  );
  assert.equal(notSeenIn([owner]).items.length, 1);
});

test("with no proof list, the note's own lines are what was not seen", () => {
  const seen = notSeenIn([note(["A.", "B."], null)]);
  assert.deepEqual(summaryOf(seen), {
    count: 2,
    of: null,
    line: "A.",
    answer: null,
  });
  assert.deepEqual(seen.items[1], { what: "B.", why: "", tryIt: "" });
});

test("only cards in Review are marked, each with its words", () => {
  const marks = unprovenCards([
    { number: 1, stage: "review", thread: [note(["A."], null)] },
    { number: 2, stage: "doing", thread: [note(["B."], null)] },
    { number: 3, stage: "review", thread: [note([], null)] },
  ]);
  assert.deepEqual(
    [...marks],
    [[1, { count: 1, of: null, line: "A.", answer: null }]],
  );
});
