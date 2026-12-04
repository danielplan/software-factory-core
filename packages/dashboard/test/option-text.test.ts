import assert from "node:assert/strict";
import { test } from "node:test";

import {
  cellsOf,
  folded,
  MOST_DIFFERENCE,
} from "../src/extensions/explorations/board/option-text.ts";

// A choice's words on the card are shown whole; only words longer than the
// kobold may write now (older boards) are folded, with a More.

test("an option's one-line difference is shown whole, an older long one folded", () => {
  const short = "Litres, hours and next service on Home";
  const long =
    "Bring onto Home what is known elsewhere: fuel in litres, running hours, next service (these are in Care today).";
  assert.equal(folded(short, MOST_DIFFERENCE), false);
  assert.equal(
    folded(` ${"x".repeat(MOST_DIFFERENCE)} `, MOST_DIFFERENCE),
    false,
  );
  assert.equal(folded(long, MOST_DIFFERENCE), true);
});

test("an option's cells of the table, in one line", () => {
  const points: { label: string; cells: Record<string, string> }[] = [
    { label: "Cost", cells: { A: "Free", B: "€5" } },
    { label: "Work", cells: { B: "A week" } },
  ];
  assert.equal(cellsOf(points, "A"), "Cost: Free · Work: —");
  assert.equal(cellsOf(undefined, "A"), "");
});
