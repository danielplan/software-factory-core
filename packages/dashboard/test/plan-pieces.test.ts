import assert from "node:assert/strict";
import { test } from "node:test";

import { piecesOf } from "../src/extensions/explorations/plan-pieces.ts";

test("a plan shows words, pictures of cards and the folded part apart", () => {
  const plan = [
    "## What people see",
    "",
    "A button.",
    "",
    "![The button](card:card-3)",
    "",
    "<details><summary>The same, exact, for Bolt</summary>",
    "",
    "One button, primary.",
    "",
    "</details>",
  ].join("\n");
  assert.deepEqual(piecesOf(plan), [
    { kind: "text", text: "## What people see\n\nA button." },
    { kind: "card", caption: "The button", card: "card-3" },
    { kind: "folded", text: "One button, primary." },
  ]);
});

test("a folded part nobody closed still shows", () => {
  assert.deepEqual(
    piecesOf("<details><summary>The same</summary>\nExact words."),
    [{ kind: "folded", text: "Exact words." }],
  );
});

test("an empty plan has no pieces", () => {
  assert.deepEqual(piecesOf("\n\n"), []);
});
