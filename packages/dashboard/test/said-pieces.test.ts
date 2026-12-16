import assert from "node:assert/strict";
import { test } from "node:test";

import { resources } from "../src/i18n/resources.ts";
import {
  endsWithStep,
  piecesOf,
  withoutQuestion,
} from "../src/extensions/explorations/said-pieces.ts";

// Doodle's question stands alone: the step "Asked you a quick question" is
// never drawn, in new turns and in old conversations that still hold it.

test("the question box's step is not shown, the other steps and the words are", () => {
  const text = [
    "It counts the board as new each time.",
    "<!-- step: read | board.ts -->",
    "<!-- step: ask -->",
  ].join("\n\n");
  assert.deepEqual(piecesOf(text), [
    { words: "It counts the board as new each time." },
    { steps: [{ name: "read", about: "board.ts" }] },
  ]);
});

test("a message of only a question has nothing to draw around it", () => {
  assert.deepEqual(piecesOf("<!-- step: ask -->"), []);
  // The step also says what was asked when the tool's line did.
  assert.deepEqual(piecesOf("<!-- step: ask | Who is it for? -->"), []);
  // Old conversations kept the question's words under the mark.
  assert.deepEqual(piecesOf("<!-- step: ask -->\n\nWho is it for?"), [
    { words: "Who is it for?" },
  ]);
});

test("the steps either side of the hidden one stay one run", () => {
  const text =
    "<!-- step: read -->\n\n<!-- step: ask -->\n\n<!-- step: write_card -->";
  assert.deepEqual(piecesOf(text), [
    {
      steps: [
        { name: "read", about: "" },
        { name: "write_card", about: "" },
      ],
    },
  ]);
});

test("a turn that ends with the question is still working until it is over", () => {
  assert.equal(endsWithStep("Words.\n\n<!-- step: ask -->"), true);
  assert.equal(endsWithStep("<!-- step: ask -->\n\nWords."), false);
});

test("no language has a line for the hidden step", () => {
  for (const locale of ["en", "it", "de"] as const) {
    const steps = resources[locale].translation.steps as Record<string, string>;
    assert.equal(steps["ask"], undefined, locale);
  }
});

test("a message that only says its question's words is not drawn twice", () => {
  const question = "Who is it for?";
  assert.equal(
    withoutQuestion("<!-- step: ask -->\n\nWho is it for?", question),
    "",
  );
  assert.equal(withoutQuestion("Who is it for?", question), "");
  // Words that say more stay.
  const more = "It counts the board as new.\n\nWho is it for?";
  assert.equal(withoutQuestion(more, question), more);
});
