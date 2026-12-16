import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { doubtsSection } from "../src/extensions/factory/builder/copy-products.ts";
import {
  doubtsIn,
  notProvenFor,
  proofFor,
} from "../src/extensions/factory/builder/not-proven.ts";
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

// What a card in Review was not seen to do: only the feature check's Proof
// decides, and the board card and the opened card say how much and what.

function copyWith(text: string): string {
  const copy = mkdtempSync(join(tmpdir(), "not-seen-"));
  const runs = join(copy, "factory", "runs");
  mkdirSync(runs, { recursive: true });
  writeFileSync(join(runs, "issue-7-x.md"), text);
  return copy;
}

const message = (body: string) => ({ body });

// A check's Proof: one promise not proven, with its short line and how to try it.
const PROOF = `## Result

### Proof

Not proven: promise 2.

1. **Promise:** The Live tab shows the builder at work.
   - **Did:** Opened the Live tab.
   - **Saw:** The steps.
   - **Verdict:** Proven: the steps run.
2. **Promise:** The tab follows a real builder through a whole card, step by
   step, until the pull request opens.
   - **Did:** Opened the Live tab with the stand-in builder.
   - **Saw:** Its quoted "**Verdict:** Proven" line was never real.
   - **Verdict:** Not proven: the wiring is right, but a real builder was
never started here, so the steps were only the stand-in's.
   - **Look at:** The Live tab with a real builder
     at work.
   - **Try it:** Start a card in Build, then open the card's Live tab.
     Watch the steps change.
`;

test("a promise is read whole: its words, its verdict over lines that wrap, its short line and how to try it", () => {
  const proof = proofFor(copyWith(PROOF), 7);
  assert.ok(proof);
  const [first, second] = proof.promises;
  assert.ok(first && second);
  assert.equal(first.verdict, "proven");
  assert.equal(second.verdict, "not-proven");
  assert.equal(
    second.promise,
    "The tab follows a real builder through a whole card, step by step, until the pull request opens.",
  );
  assert.equal(
    second.why,
    "the wiring is right, but a real builder was never started here, so the steps were only the stand-in's.",
  );
  assert.equal(second.short, "The Live tab with a real builder at work.");
  assert.equal(
    second.tryIt,
    "Start a card in Build, then open the card's Live tab. Watch the steps change.",
  );
});

test("a heading followed at once by the same heading is one", () => {
  const description =
    "## Not proven\n\n### Not proven\n\n- The page on a phone, not opened.\n";
  assert.deepEqual(doubtsIn(description), ["The page on a phone, not opened."]);
  assert.deepEqual(notProvenFor(copyWith("## Result\n"), 7, description), [
    "The page on a phone, not opened.",
  ]);
});

test("the builder's doubts do not set the mark when the check's Proof is there", () => {
  const allProven =
    "## Result\n\n### Proof\n\n1. **Promise:** It works.\n   - **Verdict:** Proven: seen.\n";
  const copy = copyWith(allProven);
  const doubt = "### Not proven\n\n- I did not open the page in a browser.";
  assert.deepEqual(notProvenFor(copy, 7, doubt), []);
  assert.deepEqual(doubtsIn(doubt), ["I did not open the page in a browser."]);
});

test("a card with no feature check keeps the builder's list as its mark", () => {
  const copy = copyWith("# Notes\n");
  assert.deepEqual(
    notProvenFor(copy, 7, "### Not proven\n\n- A.\n- B, because C."),
    ["A.", "B, because C."],
  );
});

test("the check gets the builder's doubts to settle, in its prompt", () => {
  assert.equal(doubtsSection([]), "");
  const text = doubtsSection(["The release was never published."]);
  assert.match(text, /- The release was never published\./);
  assert.match(text, /Later/);
  assert.match(text, /Try it/);
});

function note(lines: string[], proof: string | null): { body: string } {
  const read = proof === null ? null : proofFor(copyWith(proof), 7);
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
  const proof = PROOF.replace(/ {3}- \*\*Look at:\*\*[^\n]*\n[^\n]*\n/, "");
  const [item] = notSeenIn([note([], proof)]).items;
  assert.equal(
    item?.what,
    "The tab follows a real builder through a whole card, step by step, until the pull request opens",
  );
});

test("a card in Review under the older rule follows the new one, from the proof on its note", () => {
  const allProven =
    "## Result\n\n### Proof\n\n1. **Promise:** It works.\n   - **Verdict:** Proven: seen.\n";
  // The builder's doubt rode on the note as its mark; the check proved all.
  const old = note(["I did not open the page."], allProven);
  assert.deepEqual(notSeenIn([old]).items, []);
  assert.equal(summaryOf(notSeenIn([old]))?.count, 0);
  assert.equal(notSeenIn([old]).answer?.kind, "ready");
  // The owner's word that no proof is needed stays something not seen.
  const owner = note(
    ["The owner said no proof is needed: not for this one."],
    allProven,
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
