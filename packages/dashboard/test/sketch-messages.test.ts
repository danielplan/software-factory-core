import assert from "node:assert/strict";
import { test } from "node:test";

import { sketchMessage } from "../src/extensions/explorations/board/sketch-messages.ts";
import {
  silent,
  SILENT_MS,
} from "../src/extensions/explorations/board/sketch-watch.ts";

// What the page hears from an interactive sketch, and when it stops one.

const frame = {};
const answer = { kobble: 1, type: "answer", words: "5", state: "{}" };

test("only the sketch's own frame is heard, and only a message that fits", () => {
  assert.deepEqual(
    sketchMessage({ source: frame, data: answer }, frame),
    answer,
  );
  assert.equal(sketchMessage({ source: {}, data: answer }, frame), null);
  assert.equal(sketchMessage({ source: null, data: answer }, null), null);
  for (const data of [
    { ...answer, words: "x".repeat(301) },
    { ...answer, state: "x".repeat(4001) },
    { ...answer, words: "  " },
    { ...answer, kobble: 2 },
    { kobble: 1, type: "go" },
    "answer",
  ])
    assert.equal(sketchMessage({ source: frame, data }, frame), null);
});

test("a sketch silent for some seconds is gone; a page held up is not", () => {
  const at = { now: 10_000, checked: 9000, heard: 9900, hidden: false };
  assert.equal(silent(at).gone, false);
  assert.equal(silent({ ...at, heard: 10_000 - SILENT_MS - 1 }).gone, true);
  assert.equal(silent({ ...at, heard: 0, hidden: true }).gone, false);
  assert.equal(silent({ ...at, heard: 0, checked: 1000 }).gone, false);
});
