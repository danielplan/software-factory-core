import assert from "node:assert/strict";
import { test } from "node:test";

import {
  hasNotes,
  penLine,
  tagSpot,
  type NoteBox,
} from "../src/kobble/drawing-notes.ts";

const box = (
  left: number,
  top: number,
  right: number,
  bottom: number,
): NoteBox => ({ left, top, right, bottom });

const size = { width: 80, height: 18 };
const page = { width: 454, height: 300 };

const covers = (spot: { left: number; top: number }, one: NoteBox) =>
  spot.left < one.right &&
  spot.left + size.width > one.left &&
  spot.top < one.bottom &&
  spot.top + size.height > one.top;

test("the pen's line is as uneven for the same seed every time, and not for another", () => {
  const line = box(10, 10, 110, 50);
  assert.equal(
    penLine(line, "new Kind chip 0"),
    penLine(line, "new Kind chip 0"),
  );
  assert.notEqual(
    penLine(line, "new Kind chip 0"),
    penLine(line, "new Kind chip 1"),
  );
});

test("the pen's line stays near its box and ends a little past where it started", () => {
  const d = penLine(box(10, 10, 110, 50), "a");
  const numbers = d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
  const xs = numbers.filter((_, at) => at % 2 === 0);
  const ys = numbers.filter((_, at) => at % 2 === 1);
  assert.ok(Math.min(...xs) >= 8 && Math.max(...xs) <= 112, d);
  assert.ok(Math.min(...ys) >= 8 && Math.max(...ys) <= 52, d);
  // The start, and the end past it along the top.
  assert.ok((xs.at(-1) ?? 0) > (xs[0] ?? 0), d);
});

test("the tag takes a free edge: never over the words around the part", () => {
  // A chip right under a line of text.
  const chip = box(10, 42, 90, 66);
  const words = [box(12, 20, 400, 40), box(16, 46, 84, 62)];
  const spot = tagSpot([chip], size, words, page);
  for (const one of words) assert.ok(!covers(spot, one), JSON.stringify(spot));
});

test("of several places the first with a free spot takes the tag", () => {
  const crowded = box(10, 100, 200, 120);
  const free = box(10, 220, 200, 240);
  // Words on every side of the first one.
  const words = [box(0, 0, 454, 140)];
  const spot = tagSpot([crowded, free], size, words, page);
  assert.ok(spot.top > 180, JSON.stringify(spot));
});

test("with no free spot the tag covers as little as it can, inside the page", () => {
  const spot = tagSpot([box(0, 0, 100, 20)], size, [box(0, 0, 454, 300)], page);
  assert.ok(spot.left >= 0 && spot.left + size.width <= page.width);
  assert.ok(spot.top >= 0 && spot.top + size.height <= page.height);
});

test("a sketch has notes when it marks a part, asks an open spot or says something below", () => {
  assert.ok(hasNotes('<b data-new="Chip">x</b>'));
  assert.ok(hasNotes("<b data-open='When'>x</b>"));
  assert.ok(hasNotes("<b>x</b>", "Why it is there"));
  assert.ok(!hasNotes('<b data-say="Yes" data-newer="1">x</b>'));
});
