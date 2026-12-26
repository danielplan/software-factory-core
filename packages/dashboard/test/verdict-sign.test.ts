import assert from "node:assert/strict";
import { test } from "node:test";

import type { TFunction } from "i18next";

import {
  askBeforeMerge,
  doneSign,
  type Proven,
  reviewSign,
  type TryWord,
} from "../src/extensions/factory/verdict-sign.ts";

// What a card says about Try it's word, and when Merge asks first.

const t = ((key: string, values?: { count: number }) =>
  values ? `${key}:${String(values.count)}` : key) as unknown as TFunction;

const open: Proven = { total: 3, open: ["B", "C"] };
const all: Proven = { total: 3, open: [] };
const none: Proven = { total: 1, open: ["A"] };
const word = (one: TryWord["word"], say = ""): TryWord => ({ word: one, say });

test("in Review the word leads, with what was not tried", () => {
  assert.deepEqual(reviewSign(t, open, word("works")), {
    tone: "good",
    words: "factory.review.worksNotTried:2",
  });
  assert.equal(
    reviewSign(t, all, word("works"))?.words,
    "factory.review.works",
  );
  assert.equal(reviewSign(t, none, word("works"))?.tone, "look");
  assert.equal(reviewSign(t, all, word("needs you"))?.tone, "look");
  assert.equal(reviewSign(t, all, word("broken"))?.tone, "broken");
});

test("a note from before words says only what was tried; none says nothing", () => {
  assert.equal(reviewSign(t, open, null)?.words, "factory.review.notTried:2");
  assert.equal(reviewSign(t, null, null), null);
});

test("a merged card says only what was left open", () => {
  assert.equal(
    doneSign(t, open, word("works"))?.words,
    "factory.review.worksNotTried:2",
  );
  assert.equal(
    doneSign(t, open, word("needs you"))?.words,
    "factory.review.notTried:2",
  );
  assert.equal(doneSign(t, all, word("works")), null);
});

test("Merge asks first only when it needs a person or is broken", () => {
  assert.equal(askBeforeMerge(t, open, word("works")), null);
  assert.equal(askBeforeMerge(t, open, null), null);
  assert.deepEqual(askBeforeMerge(t, open, word("needs you", "Decide.")), {
    title: "factory.proof.askNeedsYou",
    lines: ["Decide."],
  });
  assert.deepEqual(askBeforeMerge(t, open, word("broken"))?.lines, ["B", "C"]);
});
