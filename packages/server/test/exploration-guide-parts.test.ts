import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { guidesFolder } from "@software-factory/skills";

import { OPENING } from "../src/extensions/explorations/opening.ts";

// A screen way is built from the product's real parts (card #699): what
// Doodle's guide says about it, beside the list the turn carries
// (component-words.test.ts).

const coach = readFileSync(
  join(guidesFolder, "exploration-coach.md"),
  "utf8",
).replace(/\s+/g, " ");

test("a screen way is built from the product's real parts, only the part the choice is about", () => {
  assert.match(coach, /A screen way is built from the product's real parts/);
  assert.match(coach, /only the part the choice is about, never a full page/);
  assert.match(coach, /their markup, classes, words and sample data/);
  assert.doesNotMatch(coach, /Draw \(HTML or SVG\)|layout and labels/);
});

test("Doodle reads the parts every time and draws by hand only a missing piece", () => {
  assert.match(coach, /Read the parts you use every time, never draw from/);
  assert.match(coach, /draw by hand only a missing piece, with real parts/);
});

test("Doodle says in the plan whether the parts came from the gallery or the code", () => {
  assert.match(
    coach,
    /say whether the parts came from its gallery or its code/,
  );
});

test("the first answer is told the same", () => {
  assert.match(OPENING, /a screen built from the product's real parts/);
});
