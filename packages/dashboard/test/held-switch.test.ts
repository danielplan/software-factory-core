import assert from "node:assert/strict";
import { test } from "node:test";

import { HOLD_MS, shownSwitch } from "../src/extensions/factory/held-switch.ts";

// The builder switch answers at once and holds the asked position until the
// board confirms it, or a few seconds pass.

test("with nothing held, the board's position shows", () => {
  assert.equal(shownSwitch(true, null), true);
  assert.equal(shownSwitch(false, null), false);
});

test("the asked position shows while the board still has the old one", () => {
  assert.equal(shownSwitch(false, true), true);
  assert.equal(shownSwitch(true, false), false);
});

test("the hold lasts four seconds", () => {
  assert.equal(HOLD_MS, 4000);
});
