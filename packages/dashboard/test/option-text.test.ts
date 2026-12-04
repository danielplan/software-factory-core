import assert from "node:assert/strict";
import { test } from "node:test";

import {
  cellsOf,
  optionHint,
} from "../src/extensions/explorations/board/option-text.ts";

// A choice's option on the card: its short name clamped, the whole of it
// shown when pointed at.

test("pointing at an option shows its whole name, then what it means", () => {
  assert.equal(
    optionHint({ name: "Always on", difference: " Watches every screen. " }),
    "Always on\nWatches every screen.",
  );
  assert.equal(optionHint({ name: "Never", difference: "" }), "Never");
});

test("an option's cells of the table, in one line", () => {
  const points: { label: string; cells: Record<string, string> }[] = [
    { label: "Cost", cells: { A: "Free", B: "€5" } },
    { label: "Work", cells: { B: "A week" } },
  ];
  assert.equal(cellsOf(points, "A"), "Cost: Free · Work: —");
  assert.equal(cellsOf(undefined, "A"), "");
});
