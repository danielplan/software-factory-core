import assert from "node:assert/strict";
import { test } from "node:test";

import {
  doodlesIdeaCount,
  isDoodlesIdea,
} from "../src/extensions/explorations/doodles-ideas.ts";
import { LOCALES } from "../src/i18n/locale.ts";
import { messagesIn } from "../src/i18n/messages.ts";

// A plan line that is Doodle's idea (not agreed, not left to it by the team's
// "you decide") stands out on the plan and is counted on the Plan button.

const line = (id: string, more: object = {}) => ({
  id,
  text: id,
  agreed: false,
  ...more,
});

test("Doodle's ideas are the lines neither agreed nor handed over, in every part, testing too", () => {
  assert.equal(isDoodlesIdea(line("l-1")), true);
  assert.equal(isDoodlesIdea(line("l-2", { agreed: true })), false);
  assert.equal(isDoodlesIdea(line("l-3", { handedOver: true })), false);
  assert.equal(doodlesIdeaCount(null), 0);
  assert.equal(
    doodlesIdeaCount({
      product: [line("l-1", { agreed: true })],
      uiux: [line("l-2")],
      tech: [line("l-3"), line("l-4", { handedOver: true })],
      testing: [line("l-5")],
    }),
    3,
  );
});

test("every language has the words for it", () => {
  for (const locale of LOCALES) {
    const t = messagesIn(locale);
    for (const words of [
      t("explore.card.ideas", { count: 3 }),
      t("explore.card.handedOver"),
    ])
      assert.ok(!words.startsWith("explore.card."), locale);
  }
});
