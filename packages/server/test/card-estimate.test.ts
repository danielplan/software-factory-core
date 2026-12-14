import assert from "node:assert/strict";
import { test } from "node:test";

import { estimateOf } from "../src/cards/cards.ts";

// What a hand-off wrote on a card about the builder's time, read back for
// the Planned cards on the Factory page.

test("a card's estimate is read from the line a hand-off wrote", () => {
  assert.equal(
    estimateOf(
      "Plan.\n\n**Estimate:** about 40–70 minutes of building (like #4).",
    ),
    "40–70 minutes",
  );
  assert.equal(
    estimateOf("**Estimate:** about 2.5–4.5 hours of building."),
    "2.5–4.5 hours",
  );
  assert.equal(estimateOf("No estimate here."), null);
});
