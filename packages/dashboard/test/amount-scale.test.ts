import assert from "node:assert/strict";
import { test } from "node:test";

import {
  meaningOf,
  sliderOf,
  startOf,
  stopsOf,
  ticksOf,
} from "../src/extensions/explorations/board/amount-scale.ts";

// A choice answered with a number: with stops, the slider moves only from
// stop to stop, starts on the recommended one, and says what it means.

const marks = [
  { at: 5, says: "Greys at a short hiccup" },
  { at: 15, says: "Fifteen missed readings, clearly not live" },
  { at: 60, says: "Calm, but an hour-old value looks live" },
];
const stopped = {
  min: 5,
  max: 60,
  step: 5,
  value: null,
  marks,
  recommended: 15,
};

test("with stops, the slider moves stop to stop, evenly spaced", () => {
  assert.deepEqual(stopsOf(stopped), [5, 15, 60]);
  const slider = sliderOf(stopped);
  assert.deepEqual([slider.min, slider.max, slider.step], [0, 2, 1]);
  assert.equal(slider.value(1), 15);
  assert.equal(slider.at(60), 2);
  assert.equal(slider.at(30), 1);
  // An older answer off the stops is shown as given, on a free scale.
  assert.equal(stopsOf({ ...stopped, value: 30 }), null);
  assert.deepEqual(
    ticksOf(stopped).map((one) => one.left),
    [0, 50, 100],
  );
});

test("it starts on the answer, else the value recommended, else the first stop", () => {
  assert.equal(startOf(stopped), 15);
  assert.equal(startOf({ ...stopped, value: 60 }), 60);
  assert.equal(startOf({ ...stopped, recommended: undefined }), 5);
  assert.equal(startOf({ min: 1, max: 10, step: 1, value: null }), 1);
});

test("what the value shown means: its mark, or the nearest one between", () => {
  assert.equal(meaningOf(stopped, 15), marks[1]?.says);
  assert.equal(meaningOf({ ...stopped, between: true }, 50), marks[2]?.says);
  assert.equal(meaningOf({ min: 1, max: 10, step: 1, value: null }, 3), null);
});

test("between the marks, any value of the scale, the marks where they fall", () => {
  const free = { ...stopped, between: true };
  assert.equal(stopsOf(free), null);
  const slider = sliderOf(free);
  assert.deepEqual([slider.min, slider.max, slider.step], [5, 60, 5]);
  assert.equal(slider.value(35), 35);
  assert.deepEqual(
    ticksOf(free).map((one) => [one.left, one.named]),
    [
      [0, true],
      [(10 / 55) * 100, true],
      [100, true],
    ],
  );
  // Values too close together are not both written.
  assert.deepEqual(
    ticksOf({ ...free, marks: [...marks, { at: 10, says: "x" }] }).map(
      (one) => one.named,
    ),
    [true, false, true, true],
  );
  // One mark is no stops.
  assert.equal(stopsOf({ ...stopped, marks: [{ at: 5, says: "x" }] }), null);
});
