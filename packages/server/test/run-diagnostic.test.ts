import assert from "node:assert/strict";
import { test } from "node:test";

import { runNote } from "../src/extensions/factory/builder/run-diagnostic.ts";

test("a step's reason keeps every paragraph and shows no key", () => {
  const note = runNote(
    [
      "Payment could not be tried.",
      "STRIPE_SECRET_KEY=abc123 AWS_SECRET_ACCESS_KEY: def456",
      "STRIPE_KEY=sk_live_ghi789",
      "Password reset: the button does nothing.",
    ].join("\n\n"),
  );
  assert.ok(note);
  assert.doesNotMatch(note, /abc123|def456|ghi789/);
  assert.match(note, /Payment could not be tried\./);
  assert.match(note, /Password reset: the button does nothing\./);
});
