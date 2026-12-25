// The feature check's extra question for a bug: was the cause corrected, or
// only covered up? Covered up goes back to Build once; after that, or when it
// cannot be told, the card waits in Review.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  checkProblems,
  type CheckInput,
} from "../src/extensions/factory/builder/check-result.ts";
import {
  notProvenFor,
  provenOrStop,
} from "../src/extensions/factory/builder/not-proven.ts";

const proven = (cause?: CheckInput["cause"]): CheckInput => ({
  promises: [{ promise: "The total is right.", verdict: "proven", saw: "12" }],
  ...(cause ? { cause } : {}),
});

const lacks = (input: CheckInput, bug?: { again: boolean }) =>
  checkProblems(input, "/nowhere", [], bug).join("\n");

test("a bug's check says whether the cause was corrected, and why when not", () => {
  assert.equal(lacks(proven()), "");
  assert.match(lacks(proven(), { again: false }), /`cause`/);
  assert.equal(lacks(proven({ verdict: "corrected" }), { again: false }), "");
  assert.match(
    lacks(proven({ verdict: "cant-tell" }), { again: false }),
    /why/,
  );
});

test("covered up goes back to Build the first time, and to Review after that", () => {
  const covered = proven({
    verdict: "covered-up",
    why: "The error is hidden.",
  });
  assert.match(lacks(covered, { again: false }), /`back`/);
  assert.equal(lacks(covered, { again: true }), "");
});

test("covered up and can't tell are open: the card waits in Review and does not stop", () => {
  for (const [verdict, words] of [
    ["covered-up", /only covered up: A longer wait\./],
    ["cant-tell", /could not be told: A longer wait\./],
  ] as const) {
    const check = {
      ...proven({ verdict, why: "A longer wait." }),
      promises: proven().promises ?? [],
    };
    assert.match(notProvenFor(check, []).join("\n"), words);
    assert.equal(provenOrStop(check), null);
  }
  const corrected = {
    ...proven({ verdict: "corrected" }),
    promises: proven().promises ?? [],
  };
  assert.deepEqual(notProvenFor(corrected, []), []);
});
