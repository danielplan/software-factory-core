import assert from "node:assert/strict";
import { test } from "node:test";

import { toTheExpert } from "../src/extensions/explorations/expert/to-the-expert.ts";

test("while talking to the Expert, what is typed starts with @Expert", () => {
  assert.equal(
    toTheExpert("Is B clear enough?", true),
    "@Expert Is B clear enough?",
  );
  assert.equal(toTheExpert("  Why a chip? ", true), "@Expert Why a chip?");
});

test("said once: a message that already starts with @Expert is left as it is", () => {
  assert.equal(
    toTheExpert("@Expert what about tabs?", true),
    "@Expert what about tabs?",
  );
  assert.equal(
    toTheExpert("@expert what about tabs?", true),
    "@expert what about tabs?",
  );
});

test("not talking to the Expert, or nothing typed: nothing changes", () => {
  assert.equal(toTheExpert("Make it bigger", false), "Make it bigger");
  assert.equal(toTheExpert("   ", true), "   ");
  assert.equal(toTheExpert("", true), "");
});
