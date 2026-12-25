// The version a signal was seen on: taken where the source says it, else
// left empty, never guessed.

import assert from "node:assert/strict";
import { test } from "node:test";

import { versionIn } from "../src/extensions/signals/backlog.ts";

test("a retrospective's issue says which version it was seen on; other text never does", () => {
  assert.equal(
    versionIn("Seen 2 times, on Kobble 0.16.6. Found by a retrospective."),
    "0.16.6",
  );
  assert.equal(versionIn("It broke after I moved to 0.16.6."), null);
});
