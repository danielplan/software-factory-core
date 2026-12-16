import assert from "node:assert/strict";
import { test } from "node:test";

import { proofSummary } from "../src/extensions/factory/proof-view.ts";

// The proof list of a card in Review, read for its opening sentence.

const one = (verdict: "proven" | "not-proven") => ({
  promise: "A promise",
  verdict,
  why: "",
  short: "",
  tryIt: "",
  screenshots: [],
});

test("no list, or an empty one, has no summary", () => {
  assert.equal(proofSummary(null), null);
  assert.equal(proofSummary({ promises: [] }), null);
});

test("every promise proven: nothing is missing", () => {
  assert.deepEqual(proofSummary({ promises: [one("proven"), one("proven")] }), {
    count: 2,
    notProven: [],
  });
});

test("the promises not proven are named by their number", () => {
  assert.deepEqual(
    proofSummary({
      promises: [
        one("proven"),
        one("not-proven"),
        one("proven"),
        one("not-proven"),
      ],
    }),
    { count: 4, notProven: [2, 4] },
  );
});
