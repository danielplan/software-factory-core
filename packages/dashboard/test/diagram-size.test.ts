import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fitting,
  LEAST_CARD,
  LEAST_SCALE,
  MOST_CARD,
  MOST_HEIGHT,
  naturalSize,
  shownOnCard,
} from "../src/extensions/explorations/board/diagram-size.ts";

// A diagram is always shown whole on the board: at its natural size when it
// fits, so its words read at the board's own size; shrunk to fit the card's
// most when bigger, never below the least scale; and, bigger still, at that
// least scale on a card that grows further, never cut.

test("a diagram's natural size comes from its viewBox", () => {
  assert.deepEqual(
    naturalSize('<svg width="100%" viewBox="-8 -8 1520.5 210" style="">'),
    { width: 1520.5, height: 210 },
  );
  assert.equal(naturalSize("<svg></svg>"), null);
  assert.equal(naturalSize('<svg viewBox="0 0 0 10">'), null);
});

test("a small diagram keeps the card's own width at its natural size", () => {
  assert.deepEqual(shownOnCard({ width: 200, height: 150 }), {
    card: LEAST_CARD,
    shown: { width: 200, height: 150 },
    scale: 1,
  });
});

test("a wider diagram that fits grows the card, not shrinks its words", () => {
  assert.deepEqual(shownOnCard({ width: 1000, height: 700 }), {
    card: 1026,
    shown: { width: 1000, height: 700 },
    scale: 1,
  });
});

test("a bigger diagram is shrunk whole to fit the card's most, keeping its shape", () => {
  const wide = shownOnCard({ width: 1240, height: 400 });
  assert.equal(wide.card, MOST_CARD);
  assert.equal(wide.scale, (MOST_CARD - 26) / 1240);
  assert.deepEqual(wide.shown, { width: MOST_CARD - 26, height: 346 });
  const tall = shownOnCard({ width: 600, height: 1000 });
  assert.equal(tall.scale, MOST_HEIGHT / 1000);
  assert.deepEqual(tall.shown, { width: 480, height: MOST_HEIGHT });
  assert.equal(tall.card, 506);
});

test("a diagram too big even shrunk stops at the least scale and grows the card further", () => {
  const { card, shown, scale } = shownOnCard({ width: 2400, height: 900 });
  assert.equal(scale, LEAST_SCALE);
  assert.deepEqual(shown, { width: 1800, height: 675 });
  assert.equal(card, 1826);
  // Mermaid's 12-pixel words stay at least 9 pixels.
  assert.equal(12 * scale, 9);
});

test("before it is drawn the card has its least width", () => {
  assert.deepEqual(shownOnCard(null), {
    card: LEAST_CARD,
    shown: null,
    scale: 1,
  });
});

test("fitting the whole picture into a space, never above its natural size", () => {
  assert.equal(
    fitting({ width: 2000, height: 500 }, { width: 1000, height: 800 }),
    0.5,
  );
  assert.equal(
    fitting({ width: 300, height: 200 }, { width: 1000, height: 800 }),
    1,
  );
});
