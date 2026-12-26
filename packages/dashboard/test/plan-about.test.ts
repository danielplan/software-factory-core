import assert from "node:assert/strict";
import { test } from "node:test";

import {
  aboutText,
  planBlocks,
  withAbout,
} from "../src/extensions/explorations/plan-about.ts";

test("the plan's text splits into the blocks a person can talk about", () => {
  assert.deepEqual(
    planBlocks("## What it does\n\nIt says so.\n\n- one\n- two"),
    ["## What it does", "It says so.", "- one\n- two"],
  );
  // A blank line inside a code block does not split it.
  assert.deepEqual(planBlocks("```\na\n\nb\n```\n\nc"), [
    "```\na\n\nb\n```",
    "c",
  ]);
});

test("a heading is not talked about, a paragraph is, in plain short words", () => {
  assert.equal(aboutText("## What it does"), null);
  assert.equal(
    aboutText("**Sold out** stands in [red](x) under `price`."),
    "Sold out stands in red under price.",
  );
  assert.equal(aboutText("- one\n- two"), "one two");
  assert.equal(aboutText("a".repeat(300))?.length, 201);
});

test("what is typed is said about the paragraph", () => {
  assert.equal(withAbout("Why?", "It says so."), "> It says so.\n\nWhy?");
  assert.equal(withAbout("Why?", null), "Why?");
});
