import assert from "node:assert/strict";
import { test } from "node:test";

import type { FactoryCard } from "../src/api/schemas/factory.ts";
import { chipOf, minutesSince } from "../src/extensions/factory/card-chip.ts";
import { messagesIn } from "../src/i18n/messages.ts";

// A board card shows one small chip only in a special case; the column names
// the stage, so a plain card shows none.

const en = messagesIn("en");
const NOW = Date.parse("2026-12-15T10:00:00Z");

const card = (over: Partial<FactoryCard> = {}): FactoryCard => ({
  number: 1,
  title: "A card",
  url: "",
  from: null,
  fix: false,
  type: null,
  pullRequest: null,
  pullRequestState: null,
  conflict: false,
  notProven: false,
  resolving: false,
  hint: false,
  unfinished: false,
  planned: false,
  estimate: null,
  waitsForKobble: false,
  builtBy: null,
  sign: null,
  ...over,
});

type Sign = NonNullable<FactoryCard["sign"]>;

const sign = (over: Partial<Sign> = {}): Sign => ({
  state: "building",
  step: null,
  session: null,
  until: null,
  reason: null,
  here: true,
  computer: null,
  account: null,
  since: "2026-12-15T09:54:00Z",
  last: "2026-12-15T09:59:00Z",
  ...over,
});

test("minutes since a time, at least one once it began", () => {
  assert.equal(minutesSince("2026-12-15T09:54:00Z", NOW), 6);
  assert.equal(minutesSince("2026-12-15T09:59:50Z", NOW), 1);
  assert.equal(minutesSince(null, NOW), null);
  assert.equal(minutesSince("not a time", NOW), null);
});

test("a plain card has no chip", () => {
  assert.equal(chipOf(card(), false, en, NOW), null);
  // The fix flag stays in the data but shows nothing.
  assert.equal(chipOf(card({ fix: true }), false, en, NOW), null);
});

test("building says for how long, in blue", () => {
  const chip = chipOf(card({ sign: sign() }), true, en, NOW);
  assert.ok(chip);
  assert.equal(chip.kind, "building");
  assert.equal(chip.tint, "blue");
  assert.equal(chip.label, "Building · 6 min");
});

test("building with no time or sign yet says only Building", () => {
  assert.equal(
    chipOf(card({ sign: sign({ since: null }) }), true, en, NOW)?.label,
    "Building",
  );
  assert.equal(chipOf(card(), true, en, NOW)?.label, "Building");
});

test("the card's own marks each have a chip", () => {
  assert.equal(
    chipOf(card({ conflict: true }), false, en, NOW)?.label,
    "Clash",
  );
  assert.equal(
    chipOf(card({ hint: true }), false, en, NOW)?.label,
    "Hint sent",
  );
  assert.equal(
    chipOf(card({ waitsForKobble: true }), false, en, NOW)?.label,
    "Waiting",
  );
  assert.equal(chipOf(card({ unfinished: true }), false, en, NOW)?.tint, "red");
});

test("a build sign comes before the card's marks", () => {
  const chip = chipOf(
    card({ conflict: true, sign: sign({ state: "stuck" }) }),
    false,
    en,
    NOW,
  );
  assert.ok(chip);
  assert.equal(chip.kind, "stuck");
});

test("a paused card's chip says Paused; the reason is in the hover", () => {
  const chip = chipOf(
    card({
      sign: sign({
        state: "paused",
        reason: "usage-limit",
        until: "2026-12-15T16:45:00Z",
      }),
    }),
    false,
    en,
    NOW,
  );
  assert.ok(chip);
  assert.equal(chip.label, "Paused");
  assert.match(chip.title, /Paused: /);
});

test("a card in Review with something not proven shows a yellow mark", () => {
  const chip = chipOf(card({ notProven: true }), false, en, NOW);
  assert.ok(chip);
  assert.equal(chip.kind, "not-proven");
  assert.equal(chip.tint, "amber");
  assert.equal(chip.label, "Not proven");
  // The mark outranks a clash: the clash box shows beside it.
  assert.equal(
    chipOf(card({ notProven: true, conflict: true }), false, en, NOW)?.kind,
    "not-proven",
  );
});
