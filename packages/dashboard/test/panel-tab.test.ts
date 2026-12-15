import assert from "node:assert/strict";
import { test } from "node:test";

import { tabOf } from "../src/extensions/factory/panel-tab.ts";

// A card's panel opens on Live while an agent works on the card, else on
// Card; Live is gone with the agent.

test("it opens on Live while an agent works, else on Card", () => {
  assert.equal(tabOf(null, true), "live");
  assert.equal(tabOf(null, false), "card");
});

test("the owner's own choice stays", () => {
  assert.equal(tabOf("activity", true), "activity");
  assert.equal(tabOf("card", true), "card");
  assert.equal(tabOf("live", true), "live");
});

test("a panel left on Live goes to Card once the agent is gone", () => {
  assert.equal(tabOf("live", false), "card");
});
