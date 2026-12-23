import assert from "node:assert/strict";
import { test } from "node:test";

import { cardWidthOf } from "../src/extensions/explorations/board/sketch-widths.ts";

// How wide each sketch's card is on the board: what its own sketch needs, and
// for ways still open the widest one's (card #846).

const needs = new Map([
  ["small", { need: 454, way: false }],
  ["wide", { need: 804, way: false }],
  ["way-a", { need: 470, way: true }],
  ["way-b", { need: 540, way: true }],
  ["way-c", { need: 300, way: true }],
]);

test("a card is as wide as its own sketch needs", () => {
  assert.equal(cardWidthOf(needs, "small", 2000), 480);
  assert.equal(cardWidthOf(needs, "wide", 2000), 840);
});

test("ways still open are all as wide as the widest of them, and no other card", () => {
  for (const way of ["way-a", "way-b", "way-c"])
    assert.equal(cardWidthOf(needs, way, 2000), 600);
});

test("before it is measured a card has the starting width", () => {
  assert.equal(cardWidthOf(needs, "new", 2000), 480);
});

test("on a phone every card is as wide as the screen", () => {
  assert.equal(cardWidthOf(needs, "small", 390), 366);
  assert.equal(cardWidthOf(needs, "way-a", 390), 366);
  assert.equal(cardWidthOf(needs, "new", 390), 366);
});
