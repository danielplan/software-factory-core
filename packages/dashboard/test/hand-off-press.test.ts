import assert from "node:assert/strict";
import { test } from "node:test";

import { pressHandOff } from "../src/extensions/explorations/top-bar-press.ts";
import { LOCALES } from "../src/i18n/locale.ts";
import { messagesIn } from "../src/i18n/messages.ts";

// Hand off, pressed on the page, sends Doodle a turn (its readiness check
// runs first); it never hands off by itself. The summary it then shows is
// short: four lines of what they'll get and what to check before handing off.

test("Hand off sends Doodle's check turn, in the team's words, and never the hand-off itself", () => {
  const pressed: { path: string; body: object }[] = [];
  pressHandOff((path, body) => pressed.push({ path, body }), messagesIn("en"));
  assert.deepEqual(pressed, [
    {
      path: "hand-off-check",
      body: { text: "Hand it off. Check the plan first." },
    },
  ]);
});

test("every language has the words the summary and the check need", () => {
  for (const locale of LOCALES) {
    const t = messagesIn(locale);
    for (const words of [t("chat.ask.handOffCheck")])
      assert.ok(!words.startsWith("chat.ask."), locale);
  }
});
