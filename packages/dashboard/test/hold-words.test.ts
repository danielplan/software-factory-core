import assert from "node:assert/strict";
import { test } from "node:test";

import { LOCALES } from "../src/i18n/locale.ts";
import { messagesIn } from "../src/i18n/messages.ts";
import { holdParts } from "../src/extensions/factory/hold-words.ts";

// The Build page's line while the factory holds new cards for the new
// Kobble: what it waits for and what starts after, with cards as links.

const plain = (parts: ReturnType<typeof holdParts>) =>
  parts.map((part) => ("card" in part ? `#${String(part.card)}` : part.text));

test("the line names the card it waits for and the ones that start after", () => {
  const parts = holdParts(
    { waitsFor: [533], next: [534, 535] },
    messagesIn("en"),
    "en",
  );
  assert.equal(
    plain(parts).join(""),
    "Waiting for #533 to finish, then starting on the new Kobble. #534 and #535 start after that.",
  );
  assert.deepEqual(
    parts.flatMap((part) => ("card" in part ? [part.card] : [])),
    [533, 534, 535],
  );
});

test("one card after it is said in the singular; none after it adds nothing", () => {
  const en = messagesIn("en");
  assert.equal(
    plain(holdParts({ waitsFor: [1, 2, 3], next: [4] }, en, "en")).join(""),
    "Waiting for #1, #2, and #3 to finish, then starting on the new Kobble. #4 starts after that.",
  );
  assert.equal(
    plain(holdParts({ waitsFor: [7], next: [] }, en, "en")).join(""),
    "Waiting for #7 to finish, then starting on the new Kobble.",
  );
});

test("with no card running, it waits for the kobolds", () => {
  assert.equal(
    plain(holdParts({ waitsFor: [], next: [9] }, messagesIn("en"), "en")).join(
      "",
    ),
    "Waiting for the kobolds to finish, then starting on the new Kobble. #9 starts after that.",
  );
});

test("it is said in every language, with every card in it", () => {
  const en = plain(
    holdParts({ waitsFor: [5], next: [6, 7] }, messagesIn("en"), "en"),
  ).join("");
  for (const locale of LOCALES) {
    const said = plain(
      holdParts({ waitsFor: [5], next: [6, 7] }, messagesIn(locale), locale),
    ).join("");
    for (const card of ["#5", "#6", "#7"]) assert.ok(said.includes(card));
    assert.ok(!said.includes("factory.hold"), locale);
    if (locale !== "en") assert.notEqual(said, en);
  }
  for (const locale of LOCALES)
    assert.notEqual(
      messagesIn(locale)("factory.card.waitsForKobble"),
      "factory.card.waitsForKobble",
    );
});
