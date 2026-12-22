import assert from "node:assert/strict";
import { test } from "node:test";

import { toTheExpert } from "../src/extensions/explorations/expert/to-the-expert.ts";

test("a Reply starts what is in the box with @Expert", () => {
  assert.equal(toTheExpert(""), "@Expert ");
  assert.equal(toTheExpert("  Why a chip? "), "@Expert Why a chip? ");
});

test("said once: a box that already starts with @Expert is left as it is", () => {
  assert.equal(toTheExpert("@Expert "), "@Expert ");
  assert.equal(
    toTheExpert("@expert what about tabs?"),
    "@expert what about tabs?",
  );
});
