import assert from "node:assert/strict";
import { test } from "node:test";

import { questionOf } from "../src/extensions/explorations/views.ts";

// The kobold's line on the list: its last question, alone.

test("the line is the last question, not the bullets before it", () => {
  const said = [
    "**Done**: the preview is off the board",
    "**To do**: someone connects a GitHub board",
    "**Size**: 170–230 minutes, over your limit",
    "",
    "Once it's connected, should I hand it off as 4 parts?",
  ].join("\n");
  assert.equal(
    questionOf(said),
    "Once it's connected, should I hand it off as 4 parts?",
  );
  assert.equal(
    questionOf("I drew it. Which one first? A or B? That is all."),
    "A or B?",
  );
  assert.equal(questionOf("Nothing to ask."), null);
});
