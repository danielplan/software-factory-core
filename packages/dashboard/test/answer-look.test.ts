import assert from "node:assert/strict";
import { test } from "node:test";

import {
  type Answer,
  asksBeforeMerge,
  LOOKS,
  sentenceOf,
} from "../src/extensions/factory/answer-look.ts";
import { messagesIn } from "../src/i18n/messages.ts";

// What a card in Review says under its answer: the check's own sentence, else
// words made from what was seen and not seen, in each language.

const answer = (kind: Answer["kind"], say = "", tried = false): Answer => ({
  kind,
  say,
  tryReal: "",
  tried,
});
const en = messagesIn("en");

test("the check's sentence is shown as it wrote it", () => {
  assert.equal(
    sentenceOf(answer("safe", "Look at it later."), ["x"], 8, en),
    "Look at it later.",
  );
});

test("without a sentence it is worded from what was seen or not seen", () => {
  assert.equal(
    sentenceOf(answer("ready"), [], 8, en),
    "All 8 points were seen working.",
  );
  assert.equal(
    sentenceOf(answer("ready"), [], 1, en),
    "Its one point was seen working.",
  );
  assert.equal(
    sentenceOf(
      answer("try-first"),
      ["The picture on GitHub.", "A phone"],
      8,
      en,
    ),
    "Not seen working: The picture on GitHub and A phone.",
  );
  assert.equal(
    sentenceOf(answer("ready", "", true), [], 8, en),
    "You tried it and it works.",
  );
  assert.equal(sentenceOf(answer("try-first"), [], 8, en), "");
});

test("the words are Italian and German too", () => {
  assert.equal(
    sentenceOf(answer("ready"), [], 8, messagesIn("it")),
    "Tutti i 8 punti sono stati visti funzionare.",
  );
  assert.equal(
    sentenceOf(answer("ready"), [], 8, messagesIn("de")),
    "Alle 8 Punkte wurden funktionierend gesehen.",
  );
});

test("each answer has one main button, and Merge asks first unless it is the main one", () => {
  assert.deepEqual(
    Object.entries(LOOKS).map(([kind, look]) => [kind, look.main]),
    [
      ["ready", "merge"],
      ["safe", "merge"],
      ["try-first", "tried"],
      ["check-again", "check-again"],
      ["broken", "send-back"],
    ],
  );
  assert.equal(asksBeforeMerge("safe"), false);
  assert.equal(asksBeforeMerge("try-first"), true);
  assert.equal(asksBeforeMerge("broken"), true);
});
