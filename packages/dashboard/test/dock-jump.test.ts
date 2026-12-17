import assert from "node:assert/strict";
import { test } from "node:test";

import { jumpsToCanvas } from "../src/extensions/explorations/dock-jump.ts";

// An exploration the team started on a page opens as a chat; the first
// drawing, choice or prototype takes the window to its canvas. One reopened
// with things on its board, or handed over by Sprocket, stays in the window.

test("the first thing drawn while in the chat opens the canvas", () => {
  assert.equal(jumpsToCanvas({ chatFirst: true, first: 0, now: 1 }), true);
});

test("nothing drawn yet: the chat stays", () => {
  assert.equal(jumpsToCanvas({ chatFirst: true, first: 0, now: 0 }), false);
});

test("not read yet: nothing to compare with", () => {
  assert.equal(jumpsToCanvas({ chatFirst: true, first: null, now: 2 }), false);
});

test("reopened with things already on the board: it stays", () => {
  assert.equal(jumpsToCanvas({ chatFirst: true, first: 2, now: 3 }), false);
});

test("handed over by Sprocket: it stays, as before", () => {
  assert.equal(jumpsToCanvas({ chatFirst: false, first: 0, now: 1 }), false);
});
