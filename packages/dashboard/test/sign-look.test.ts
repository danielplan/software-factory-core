import assert from "node:assert/strict";
import { test } from "node:test";

import type { BuildSign } from "../src/api/schemas/build-sign.ts";
import { LOCALES } from "../src/i18n/locale.ts";
import { messagesIn } from "../src/i18n/messages.ts";
import { resources } from "../src/i18n/resources.ts";
import { signWords, TINTS } from "../src/extensions/factory/sign-look.ts";

// The status sign on a card in Building: each state in words (not colour
// alone), its tint, where the card is built, and the sentence on hover.

const en = messagesIn("en");
const time = (iso: string | null) => (iso ? iso.slice(11, 16) : "");

const sign = (over: Partial<BuildSign> = {}): BuildSign => ({
  state: "building",
  step: null,
  session: null,
  until: null,
  reason: null,
  here: true,
  computer: null,
  account: null,
  since: "2026-12-12T14:02:00Z",
  last: "2026-12-12T14:20:00Z",
  ...over,
});

test("building shows its step, and its session when a step has several", () => {
  assert.equal(signWords(sign({ step: "Checks" }), en, time).label, "Checks");
  assert.equal(
    signWords(sign({ step: "Implement", session: { n: 2, of: 3 } }), en, time)
      .label,
    "Implement 2/3",
  );
  assert.equal(signWords(sign(), en, time).label, "Building");
});

test("each state says what it is in words, with its tint", () => {
  const states: [BuildSign["state"], string, string][] = [
    ["asks", "Asks you", "amber"],
    ["paused", "Paused", "amber"],
    ["held", "Held", "grey"],
    ["stuck", "Stuck", "red"],
    ["no-sign", "No sign", "amber"],
    ["building", "Building", "blue"],
  ];
  for (const [state, label, tint] of states) {
    const words = signWords(sign({ state }), en, time);
    assert.equal(words.label, label);
    assert.equal(words.tint, tint);
    assert.equal(TINTS[state], tint);
  }
});

test("a pause says its reason and when it carries on by itself", () => {
  const until = "2026-12-12T17:45:00Z";
  const reasons: [NonNullable<BuildSign["reason"]>, string][] = [
    ["usage-limit", "Claude's usage limit is reached"],
    ["github-slow", "GitHub didn't answer in time"],
    ["github-limit", "GitHub's hourly limit is used up"],
    ["claude-unreachable", "Claude could not be reached"],
    ["disk-full", "There is not enough room on the disk"],
    ["folder-busy", "A program still runs in the card's old folder"],
  ];
  for (const [reason, words] of reasons) {
    const said = signWords(sign({ state: "paused", until, reason }), en, time);
    assert.equal(
      said.label,
      `Paused: ${words}. Carries on by itself at about 17:45`,
    );
    assert.match(said.why, new RegExp(`^Paused: ${words}\\. .*17:45`));
  }
});

test("a pause with no reason (written before it was kept) says only that it carries on", () => {
  const said = signWords(
    sign({ state: "paused", until: "2026-12-12T17:45:00Z" }),
    en,
    time,
  );
  assert.equal(said.label, "Paused, carries on by itself at about 17:45");
  assert.doesNotMatch(said.why, /usage limit/i);
  assert.match(said.why, /17:45/);
});

test("every pause reason has words in every language", () => {
  for (const locale of LOCALES) {
    const t = messagesIn(locale);
    for (const reason of [
      "usage-limit",
      "github-slow",
      "github-limit",
      "claude-unreachable",
      "disk-full",
      "folder-busy",
    ] as const) {
      const said = signWords(
        sign({ state: "paused", until: "2026-12-12T17:45:00Z", reason }),
        t,
        time,
      );
      assert.doesNotMatch(said.label, /factory\./);
      assert.doesNotMatch(said.why, /factory\./);
    }
  }
});

test("where it is built: this computer, or the computer and the account", () => {
  assert.equal(signWords(sign(), en, time).where, "This computer");
  const there = sign({
    here: false,
    computer: "Michele's Mac",
    account: "SebastianoDruda",
  });
  assert.equal(
    signWords(there, en, time).where,
    "Michele's Mac, SebastianoDruda",
  );
  assert.equal(
    signWords(sign({ here: false, account: "SebastianoDruda" }), en, time)
      .where,
    "SebastianoDruda",
  );
  assert.equal(
    signWords(sign({ here: false }), en, time).where,
    "Another computer",
  );
});

test("the sentence says since when; the last sign only for a card built on another computer", () => {
  const words = signWords(sign({ step: "Checks" }), en, time);
  assert.match(words.why, /since 14:02/);
  assert.match(words.why, /Building on this computer/);
  assert.doesNotMatch(words.why, /last sign/i);
  const away = sign({ here: false, computer: "Mac" });
  assert.match(
    signWords(away, en, time).why,
    /^Building on Mac, since 14:02\. Last sign of life at 14:20\.$/,
  );
  assert.match(
    signWords(sign({ state: "asks", here: false, computer: "Mac" }), en, time)
      .why,
    /Last sign of life at 14:20\./,
  );
  assert.doesNotMatch(
    signWords(sign({ state: "asks" }), en, time).why,
    /last sign/i,
  );
  const quiet = signWords(
    sign({ state: "no-sign", here: false, computer: "Mac" }),
    en,
    time,
  );
  assert.match(quiet.why, /No sign of life from Mac since 14:20/);
});

test("every state has its words in every language", () => {
  for (const locale of LOCALES) {
    const t = messagesIn(locale);
    for (const state of Object.keys(TINTS) as BuildSign["state"][]) {
      const words = signWords(sign({ state, step: "x" }), t, time);
      assert.ok(
        words.label.trim() !== "" && !words.label.startsWith("factory."),
      );
      assert.ok(!words.why.startsWith("factory."), `${locale} ${state}`);
    }
  }
});

// The words themselves, every area's file (i18n/resources.ts holds them all).
function textsOf(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  return Object.entries(value as Record<string, unknown>).flatMap(
    ([key, inner]) => textsOf(inner, path ? `${path}.${key}` : key),
  );
}

test("no word Kobble shows holds a middle dot, in any language", () => {
  const dotted = LOCALES.flatMap((locale) =>
    textsOf(resources[locale].translation)
      .filter(([, text]) => text.includes("·"))
      .map(([key]) => `${locale} ${key}`),
  );
  assert.deepEqual(dotted, []);
});

test("no dot between words in the sign's words, in any language", () => {
  for (const locale of LOCALES) {
    const t = messagesIn(locale);
    for (const state of Object.keys(TINTS) as BuildSign["state"][]) {
      for (const here of [true, false]) {
        const words = signWords(
          sign({
            state,
            here,
            step: "Refactor",
            session: { n: 2, of: 3 },
            computer: "Mac",
            account: "Someone",
            until: "2026-12-12T17:45:00Z",
            reason: state === "paused" ? "usage-limit" : null,
          }),
          t,
          time,
        );
        assert.ok(!words.label.includes("·"), `${locale} ${state} label`);
        assert.ok(!words.why.includes("·"), `${locale} ${state} why`);
        assert.ok(!words.where.includes("·"), `${locale} ${state} where`);
      }
    }
  }
});
