import assert from "node:assert/strict";
import { test } from "node:test";

import { buildingNow } from "../src/extensions/explorations/chat-wait.ts";
import { messagesIn } from "../src/i18n/messages.ts";
import { LOCALES } from "../src/i18n/locale.ts";

// The chat waits while Doodle builds a prototype of the exploration.

test("the chat waits while a prototype is being built, or waits its turn to be", () => {
  assert.equal(buildingNow([]), false);
  assert.equal(
    buildingNow([{ making: false }, { making: false }]),
    false,
    "nothing is being built",
  );
  assert.equal(buildingNow([{ making: false }, { making: true }]), true);
});

test("why the chat waits is said in all three languages, and names Doodle", () => {
  for (const locale of LOCALES) {
    const line = messagesIn(locale)("explore.talk.building");
    assert.notEqual(line, "explore.talk.building", locale);
    assert.match(line, /Doodle/, locale);
  }
});
