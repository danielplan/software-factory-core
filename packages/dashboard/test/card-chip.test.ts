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
  notSeen: null,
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

test("building before the first step says Building and for how long, in blue", () => {
  const chip = chipOf(card({ sign: sign() }), true, en, NOW);
  assert.ok(chip);
  assert.equal(chip.kind, "building");
  assert.equal(chip.tint, "blue");
  assert.equal(chip.label, "Building 6 min");
  assert.deepEqual(chip.parts, { main: "Building", rest: "6 min" });
});

test("building names the step it is on, the minutes are that step's, no dot between", () => {
  const chip = chipOf(
    card({ sign: sign({ step: "Refactor", since: "2026-12-15T09:56:00Z" }) }),
    true,
    en,
    NOW,
  );
  assert.ok(chip);
  assert.equal(chip.label, "Refactor 4 min");
  assert.deepEqual(chip.parts, { main: "Refactor", rest: "4 min" });
  assert.ok(!chip.label.includes("·"));
});

test("a step with several sessions is still named by the step alone", () => {
  const chip = chipOf(
    card({ sign: sign({ step: "Implement", session: { n: 2, of: 3 } }) }),
    true,
    en,
    NOW,
  );
  assert.equal(chip?.label, "Implement 6 min");
});

test("a card built on another computer names its step the same way", () => {
  const chip = chipOf(
    card({
      sign: sign({ step: "Run the checks", here: false, computer: "Mac" }),
    }),
    true,
    en,
    NOW,
  );
  assert.equal(chip?.label, "Run the checks 6 min");
});

test("the step is said in the language shown, a team's own step by its own name", () => {
  const names = (name: string) => (name === "Refactor" ? "Überarbeiten" : name);
  const chip = (step: string) =>
    chipOf(card({ sign: sign({ step }) }), true, en, NOW, names);
  assert.equal(chip("Refactor")?.label, "Überarbeiten 6 min");
  assert.equal(chip("Triage")?.label, "Triage 6 min");
});

test("a long step name stays one label; the chip truncates it", () => {
  const long = "Eine ziemlich lange Schrittbezeichnung der Mannschaft";
  const chip = chipOf(card({ sign: sign({ step: long }) }), true, en, NOW);
  assert.equal(chip?.parts.main, long);
});

test("building with no time or sign yet says only Building", () => {
  assert.equal(
    chipOf(card({ sign: sign({ since: null }) }), true, en, NOW)?.label,
    "Building",
  );
  assert.equal(chipOf(card(), true, en, NOW)?.label, "Building");
  assert.equal(
    chipOf(
      card({ sign: sign({ since: null, step: "Implement" }) }),
      true,
      en,
      NOW,
    )?.label,
    "Implement",
  );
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
  assert.ok(!chip.title.includes("·"));
});

test("asking and stuck chips say it in words, with no dot", () => {
  for (const [state, label] of [
    ["asks", "Asks you"],
    ["stuck", "Stuck"],
  ] as const) {
    const chip = chipOf(card({ sign: sign({ state }) }), false, en, NOW);
    assert.ok(chip);
    assert.equal(chip.label, label);
    assert.deepEqual(chip.parts, { main: label, rest: null });
    assert.ok(!chip.title.includes("·"));
  }
});

const seen = (count: number, of: number | null) => ({
  count,
  of,
  line: "The Live tab with a real builder at work",
  answer: null,
});

const answered = (
  kind: "ready" | "safe" | "try-first" | "check-again" | "broken",
  say = "",
) => ({
  ...seen(kind === "ready" ? 0 : 1, 8),
  answer: { kind, say, tryReal: "", tried: false },
});

test("a card in Review with an answer shows the answer in its own colour, in every language", () => {
  const looks = [
    [
      "ready",
      "green",
      "Ready to merge",
      "Pronta da unire",
      "Bereit zum Zusammenführen",
    ],
    [
      "safe",
      "green",
      "Safe to merge",
      "Si può unire",
      "Kann zusammengeführt werden",
    ],
    [
      "try-first",
      "amber",
      "Try this first",
      "Provala prima",
      "Zuerst ausprobieren",
    ],
    [
      "check-again",
      "amber",
      "Check again",
      "Controlla di nuovo",
      "Noch einmal prüfen",
    ],
    ["broken", "red", "Broken", "Non funziona", "Kaputt"],
  ] as const;
  for (const [kind, tint, english, italian, german] of looks) {
    const chip = chipOf(card({ notSeen: answered(kind) }), false, en, NOW);
    assert.equal(chip?.kind, kind);
    assert.equal(chip.tint, tint);
    assert.equal(chip.label, english);
    assert.ok(!chip.label.includes("·"));
    const in_ = (language: "it" | "de") =>
      chipOf(
        card({ notSeen: answered(kind) }),
        false,
        messagesIn(language),
        NOW,
      )?.label;
    assert.equal(in_("it"), italian);
    assert.equal(in_("de"), german);
  }
});

test("the chip's hover is the check's sentence, else what was not seen, else how many were seen", () => {
  const hover = (notSeen: ReturnType<typeof answered>) =>
    chipOf(card({ notSeen }), false, en, NOW)?.title;
  assert.equal(
    hover(answered("safe", "Look at it after your next hand-off.")),
    "Look at it after your next hand-off.",
  );
  assert.equal(
    hover(answered("try-first")),
    "Not seen working: The Live tab with a real builder at work.",
  );
  assert.equal(hover(answered("ready")), "All 8 points were seen working.");
});

test("a card in Review with something not seen shows a yellow mark that says how much", () => {
  const chip = chipOf(card({ notSeen: seen(1, 10) }), false, en, NOW);
  assert.ok(chip);
  assert.equal(chip.kind, "not-proven");
  assert.equal(chip.tint, "amber");
  assert.equal(chip.label, "1 of 10 not seen");
  assert.ok(!chip.title.includes("·"));
  assert.equal(
    chipOf(card({ notSeen: seen(3, 6) }), false, en, NOW)?.label,
    "3 of 6 not seen",
  );
  // Without a proof list there is no total to count in.
  assert.equal(
    chipOf(card({ notSeen: seen(2, null) }), false, en, NOW)?.label,
    "2 not seen",
  );
  // The mark outranks a clash: the clash box shows beside it.
  assert.equal(
    chipOf(card({ notSeen: seen(1, 2), conflict: true }), false, en, NOW)?.kind,
    "not-proven",
  );
});

test("the mark is said in Italian and German too, with the right plural", () => {
  const it = chipOf(
    card({ notSeen: seen(1, 10) }),
    false,
    messagesIn("it"),
    NOW,
  );
  assert.equal(it?.label, "1 su 10 non visto");
  assert.equal(
    chipOf(card({ notSeen: seen(3, 6) }), false, messagesIn("it"), NOW)?.label,
    "3 su 6 non visti",
  );
  assert.equal(
    chipOf(card({ notSeen: seen(3, 6) }), false, messagesIn("de"), NOW)?.label,
    "3 von 6 nicht gesehen",
  );
});
