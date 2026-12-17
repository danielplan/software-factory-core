import assert from "node:assert/strict";
import { test } from "node:test";

import { choiceRows } from "../src/components/ai-elements/choices-sending.ts";

// A tapped answer shows loading at once and the others wait, until the
// question folds to what was picked (the question then leaves, so nothing
// here ever clears it but a refusal).

test("nothing sent: every row can be tapped", () => {
  assert.deepEqual(choiceRows(["A", "B"], null), ["idle", "idle"]);
});

test("the tapped answer loads, the others wait", () => {
  assert.deepEqual(choiceRows(["A", "B", "C"], ["B"]), [
    "held",
    "sending",
    "held",
  ]);
});

test("several ticked answers all load", () => {
  assert.deepEqual(choiceRows(["A", "B", "C"], ["A", "C"]), [
    "sending",
    "held",
    "sending",
  ]);
});

test("own words loaded: every row waits, none loads", () => {
  assert.deepEqual(choiceRows(["A", "B"], []), ["held", "held"]);
});
