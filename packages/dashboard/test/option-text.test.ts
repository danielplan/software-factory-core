import assert from "node:assert/strict";
import { test } from "node:test";

import { cellsOf } from "../src/extensions/explorations/board/option-text.ts";

// The table's cells of one option, in one line; the card never folds a
// choice's words (card #530).

test("an option's cells of the table, in one line", () => {
  const points: { label: string; cells: Record<string, string> }[] = [
    { label: "Cost", cells: { A: "Free", B: "€5" } },
    { label: "Work", cells: { B: "A week" } },
  ];
  assert.equal(cellsOf(points, "A"), "Cost: Free · Work: —");
  assert.equal(cellsOf(undefined, "A"), "");
});
