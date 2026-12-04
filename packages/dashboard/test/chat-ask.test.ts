import assert from "node:assert/strict";
import { test } from "node:test";

import { explorationPageSchema } from "../src/api/schemas/explorations.ts";
import { holeOf } from "../src/extensions/explorations/expert/hole.ts";
import {
  foldedWords,
  pickedWords,
} from "../src/extensions/explorations/ask-words.ts";
import { LOCALES } from "../src/i18n/locale.ts";
import { messagesIn } from "../src/i18n/messages.ts";

// Doodle's quick questions on the page: what a tap sends as the person's
// own message, what a folded question says, in every language; and an
// Expert's point read at a glance, its older long text cut at its first
// sentence.

const ask = {
  id: "ask-1",
  kind: "answers" as const,
  question: "What should be better?",
  about: "Who it's for",
  chips: [{ label: "When to refill" }, { label: "Clearer numbers" }],
};

test("a tap sends “about: answer” as the person's message", () => {
  assert.equal(
    pickedWords(ask, ["When to refill"]),
    "Who it's for: When to refill",
  );
  assert.equal(
    pickedWords({ ...ask, about: undefined }, [
      "When to refill",
      "Clearer numbers",
    ]),
    "When to refill, Clearer numbers",
  );
});

test("a folded question says what was picked, confirmed, or answered in own words, in every language", () => {
  const en = messagesIn("en");
  assert.equal(
    foldedWords(ask, { picked: ["When to refill"] }, en),
    "Picked: When to refill",
  );
  assert.equal(
    foldedWords(ask, { own: true }, en),
    "Answered in your own words",
  );
  const confirm = {
    id: "a",
    kind: "confirm" as const,
    statement: "Fewer calls",
  };
  assert.equal(foldedWords(confirm, { picked: ["yes"] }, en), "Confirmed");
  for (const locale of LOCALES) {
    const t = messagesIn(locale);
    for (const key of [
      "chat.ask.ownWords",
      "chat.ask.yes",
      "chat.ask.change",
      "chat.toEnd",
      "explore.talk.tryAgain",
      "explore.expert.whyLine",
    ] as const)
      assert.notEqual(t(key), key, `${locale}: ${key}`);
    assert.match(t("explore.expert.fixThis", { fix: "X" }), /X$/, locale);
  }
});

test("the page reads a message's quick question, answered or not", () => {
  const read = explorationPageSchema.shape.talk.shape.messages.parse([
    { from: "kobold", text: "Who?", ask },
    {
      from: "kobold",
      text: "Right?",
      ask: {
        id: "ask-2",
        kind: "confirm",
        statement: "Fewer calls",
        goal: true,
        answered: { picked: ["yes"] },
      },
    },
  ]);
  assert.equal(read[0]?.ask?.kind, "answers");
  assert.deepEqual(read[1]?.ask?.answered, { picked: ["yes"] });
});

test("an Expert's hole is one line; an older long point is cut at its first sentence, the rest folded", () => {
  assert.deepEqual(holeOf(" Readings arrive hours apart. "), {
    hole: "Readings arrive hours apart.",
    more: "",
  });
  const old =
    "Readings arrive hours apart today, not every minute, so after 10 minutes nearly every unit would show the red line all day. Find out how often a real unit sends a reading.";
  const { hole, more } = holeOf(old);
  assert.match(hole, /^Readings arrive .* all day\.$/);
  assert.equal(more, "Find out how often a real unit sends a reading.");
  const unbroken = "x".repeat(120);
  assert.deepEqual(holeOf(unbroken), { hole: unbroken, more: "" });
});
