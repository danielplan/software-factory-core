import assert from "node:assert/strict";
import { test } from "node:test";

import { unreadable } from "../src/api/client.ts";

// After an update the page may be another Kobble than the factory still
// running (issue #403): it says which one to start again.
test("an answer the page cannot read names the Kobble that is behind", () => {
  assert.match(
    unreadable(null, "0.15.30"),
    /older Kobble.*0\.15\.30.*start the factory again/,
  );
  assert.match(
    unreadable("0.15.29", "0.15.30"),
    /runs Kobble 0\.15\.29.*0\.15\.30.*start the factory again/,
  );
  assert.match(unreadable("0.15.31", "0.15.30"), /reload the page/);
  assert.match(unreadable("0.15.30", "0.15.30"), /cannot read/);
});
