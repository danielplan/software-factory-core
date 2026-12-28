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
  assert.deepEqual(
    piecesOf(withoutQuestion("<!-- step: ask -->\n\nWho is it for?", question)),
    [],
  );
  assert.equal(withoutQuestion("Who is it for?", question), "");
  // Words that say more stay, without the repeated question.
  const more = "It counts the board as new.\n\nWho is it for?";
  assert.equal(withoutQuestion(more, question), "It counts the board as new.");
});

// Messages as they were kept before: the server added the question's words to
// a turn that said nothing but steps.

test("steps then the question: the steps stay, the question shows only in the box", () => {
  const question = "Which way should the board go?";
  const text = `<!-- step: draw | board -->\n\n<!-- step: plan -->\n\n${question}`;
  const shown = withoutQuestion(text, question);
  assert.deepEqual(piecesOf(shown), [
    {
      steps: [
        { name: "draw", about: "board" },
        { name: "plan", about: "" },
      ],
    },
  ]);
});

test("steps with the question's mark, then the question's words", () => {
  const question = "Which way?";
  const text = `<!-- step: draw -->\n\n<!-- step: ask -->\n\n${question}`;
  assert.deepEqual(piecesOf(withoutQuestion(text, question)), [
    { steps: [{ name: "draw", about: "" }] },
  ]);
});

test("words then the question repeated as the last paragraph: only that paragraph goes", () => {
  const question = "Which way?";
  const text = `It counts the board as new.\n\nIt also forgets the order.\n\n${question}`;
  assert.deepEqual(piecesOf(withoutQuestion(text, question)), [
    { words: "It counts the board as new.\n\nIt also forgets the order." },
  ]);
});

test("steps, words and the question: both the steps and the words stay", () => {
  const question = "Which way?";
  const text = `<!-- step: read -->\n\nIt counts the board as new.\n\n${question}`;
  assert.deepEqual(piecesOf(withoutQuestion(text, question)), [
    { steps: [{ name: "read", about: "" }] },
    { words: "It counts the board as new." },
  ]);
});

test("a last paragraph that is not the same question stays", () => {
  const question = "Which way?";
  for (const last of [
    "Which way do you want?",
    "Which way? Tell me.",
    "Which of the two ways?",
  ]) {
    const text = `<!-- step: read -->\n\nIt counts.\n\n${last}`;
    assert.equal(withoutQuestion(text, question), text, last);
  }
  // The question inside an earlier paragraph is not the last one either.
  const earlier = `${question}\n\nIt counts.`;
  assert.equal(withoutQuestion(earlier, question), earlier);
});

test("a last paragraph that restates the question loosely goes too", () => {
  const question = "Which way should the board go?";
  for (const last of [
    "which way should the board go?",
    "**Which way should the board go?**",
    "Which way should the board go",
    "Which way should the board go ?!",
    "_Which way_ should the *board* go?",
    "  Which   way should the board go?  ",
  ]) {
    const text = `It counts the board as new.\n\n${last}`;
    assert.equal(
      withoutQuestion(text, question),
      "It counts the board as new.",
      last,
    );
  }
  // Also in the German and Italian spellings: letters with marks count as letters.
  assert.equal(withoutQuestion("Für wen ist das?!", "Für wen ist das"), "");
  assert.equal(withoutQuestion("**Per chi è?**", "Per chi è?"), "");
});

test("a question of only marks has nothing to match, and other words stay", () => {
  assert.equal(withoutQuestion("?!", "?"), "?!");
  const text = "It counts.\n\nWhich way should it go, then?";
  assert.equal(withoutQuestion(text, "Which way should the board go?"), text);
});

test("what they'll get is not said a second time above its box", () => {
  const lines = ["One button saves the orders.", "A line says when it fails."];
  const text = `<!-- step: settled | Only the packing room -->\n\n${lines.join("\n")}`;
  assert.doesNotMatch(withoutQuestion(text, lines.join("\n")), /One button/);
});
