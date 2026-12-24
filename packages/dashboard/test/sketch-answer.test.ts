import assert from "node:assert/strict";
import { test } from "node:test";

import { sketchBar } from "../src/extensions/explorations/board/sketch-answer.ts";

const four = { words: "4 reminders", state: '"4"' };

test("Send shows from the start what the sketch holds, before it is touched", () => {
  assert.deepEqual(
    sketchBar({ answer: null, sent: null, starts: "3 reminders", open: true }),
    { now: { words: "3 reminders", state: "null" }, done: false },
  );
});

test("what was sent shows as sent until the sketch is changed, or asked about again", () => {
  const bar = { answer: null, sent: four, starts: "3 reminders" };
  assert.deepEqual(sketchBar({ ...bar, open: false }), {
    now: four,
    done: true,
  });
  assert.equal(sketchBar({ ...bar, open: true }).done, false);
  const changed = { words: "5 reminders", state: '"5"' };
  assert.equal(sketchBar({ ...bar, answer: changed, open: false }).done, false);
});

test("an older sketch without a starting answer has no bar until it says one", () => {
  assert.equal(
    sketchBar({ answer: null, sent: null, starts: undefined, open: true }).now,
    undefined,
  );
});
