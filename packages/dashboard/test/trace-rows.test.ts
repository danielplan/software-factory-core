import assert from "node:assert/strict";
import { test } from "node:test";

import { nextRows, rowsOf, shiftOf, startRows } from "../src/lib/trace-rows.ts";

// A trace that is a rolling window adds its new step at the end; the rows
// that stay keep their keys, so none of them moves or draws again.

test("how far a window moved on", () => {
  assert.equal(shiftOf([], ["a"]), 0);
  assert.equal(shiftOf(["a", "b"], ["a", "b", "c"]), 0);
  assert.equal(shiftOf(["a", "b", "c"], ["b", "c", "d"]), 1);
  assert.equal(shiftOf(["a", "b", "c"], ["c", "d", "e"]), 2);
  // Nothing left of the old list: another list.
  assert.equal(shiftOf(["a", "b"], ["x", "y"]), 2);
  assert.equal(shiftOf(["a", "b"], []), 2);
});

test("a new step is one new row; the others keep their keys", () => {
  const first = startRows(["a", "b"]);
  const next = nextRows(first, ["a", "b", "c"]);
  assert.deepEqual(
    rowsOf(next).map((row) => row.key),
    [0, 1, 2],
  );
  assert.deepEqual(next.gone, []);
});

test("a full window drops its oldest row, which fades out, and the rest keep their keys", () => {
  const full = startRows(["a", "b", "c"]);
  const next = nextRows(full, ["b", "c", "d"]);
  assert.deepEqual(
    rowsOf(next).map((row) => [row.key, row.step]),
    [
      [1, "b"],
      [2, "c"],
      [3, "d"],
    ],
  );
  assert.deepEqual(next.gone, [{ key: 0, step: "a" }]);
  // The same step again and again still moves on by one.
  const again = nextRows(next, ["c", "d", "e"]);
  assert.deepEqual(
    rowsOf(again).map((row) => row.key),
    [2, 3, 4],
  );
});

test("another list replaces the rows, with keys no old row had", () => {
  const next = nextRows(startRows(["a", "b"]), ["x"]);
  assert.deepEqual(rowsOf(next), [{ key: 2, step: "x" }]);
  assert.deepEqual(next.gone, []);
});
