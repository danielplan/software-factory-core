import assert from "node:assert/strict";
import { test } from "node:test";

import { pressHandOff } from "../src/extensions/explorations/top-bar-press.ts";
import { readyJourneyWords } from "../src/extensions/explorations/ready-drawn.ts";
import { LOCALES } from "../src/i18n/locale.ts";
import { messagesIn } from "../src/i18n/messages.ts";

// Hand off, pressed on the page, sends Doodle a turn (its readiness check
// runs first); it never hands off by itself. The summary it then shows is
// drawn: journeys, what each step needs, what was settled.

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

test("every language has the words the drawn summary and the check need", () => {
  for (const locale of LOCALES) {
    const t = messagesIn(locale);
    for (const words of [
      t("chat.ask.handOffCheck"),
      t("chat.ask.needs"),
      t("chat.ask.settled"),
    ])
      assert.ok(!words.startsWith("chat.ask."), locale);
  }
});

test("a ready card with journeys is drawn, one without is not", () => {
  const lines = ["a", "b"];
  assert.equal(readyJourneyWords({ lines }), null);
  const drawn = readyJourneyWords({
    lines,
    journeys: [{ name: "Add", steps: [{ step: "Record", needs: "a mic" }] }],
    settled: ["Install offered"],
  });
  assert.deepEqual(drawn, {
    journeys: [{ name: "Add", steps: [{ step: "Record", needs: "a mic" }] }],
    settled: ["Install offered"],
  });
});
