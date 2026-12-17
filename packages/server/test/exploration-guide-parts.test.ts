import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { guidesFolder } from "@software-factory/skills";

import { OPENING } from "../src/extensions/explorations/opening.ts";

// A screen way is a collage of the product's real parts (cards #699 and
// #700): what Doodle's guide says about it, beside the list the turn carries
// (component-words.test.ts) and the check on a new piece (new-pieces.test.ts).

const coach = readFileSync(
  join(guidesFolder, "exploration-coach.md"),
  "utf8",
).replace(/\s+/g, " ");

test("a screen way is built from the product's real parts, only the part the choice is about", () => {
  assert.match(
    coach,
    /A screen way is a collage built from the product's real parts/,
  );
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

test("a thing the product lacks is drawn to fit the real ones, never marked fake, and only it is marked, quietly, as new", () => {
  assert.match(coach, /draw by hand only a missing piece, with real parts/);
  assert.match(coach, /to fit them \(their tokens, words, behaviour\)/);
  assert.match(coach, /never marked fake/);
  assert.match(coach, /Mark only that new or changed thing `data-new="/);
  assert.match(coach, /"A new kind of part" when none is close/);
});

test("a sketch is no browser frame and no page chrome, so it is not taken for the working app", () => {
  assert.match(coach, /never a full page, browser frame or page chrome/);
});

test("the collage is for iterating, and after the pick one line still offers the picked way as a prototype in the real app", () => {
  assert.match(
    coach,
    /The collage is for iterating, the real app for after the pick/,
  );
  assert.match(coach, /offer one line, try the picked way as a prototype\?/);
  assert.match(coach, /Never start unasked/);
  assert.match(coach, /`prototype` `start` builds it/);
  assert.match(OPENING, /A prototype comes only after a pick/);
});
