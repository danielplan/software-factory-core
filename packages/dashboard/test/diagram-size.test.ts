import assert from "node:assert/strict";
import { test } from "node:test";

import {
  fitting,
  LEAST_CARD,
  MOST_CARD,
  MOST_HEIGHT,
  naturalSize,
  shownOnCard,
} from "../src/extensions/explorations/board/diagram-size.ts";

// A diagram is shown on the board at its natural size, so its words read at
// the board's own size: the card grows with it up to a most, and a bigger
// one shows a part, opened whole in the large view.

test("a diagram's natural size comes from its viewBox", () => {
  assert.deepEqual(
    naturalSize('<svg width="100%" viewBox="-8 -8 1520.5 210" style="">'),
    { width: 1520.5, height: 210 },
  );
  assert.equal(naturalSize("<svg></svg>"), null);
  assert.equal(naturalSize('<svg viewBox="0 0 0 10">'), null);
});

test("a small diagram keeps the card's own width and is shown whole", () => {
  const { card, shown, cut } = shownOnCard({ width: 200, height: 150 });
  assert.equal(card, LEAST_CARD);
  assert.deepEqual(shown, { width: 200, height: 150 });
  assert.equal(cut, false);
});

test("a wider diagram grows the card, not shrinks its words", () => {
  const { card, shown, cut } = shownOnCard({ width: 600, height: 300 });
  assert.equal(card, 626);
  assert.deepEqual(shown, { width: 600, height: 300 });
  assert.equal(cut, false);
});

test("a very wide or tall diagram shows a part at its natural size, said to be cut", () => {
  const { card, shown, cut } = shownOnCard({ width: 1800, height: 900 });
  assert.equal(card, MOST_CARD);
  assert.deepEqual(shown, { width: MOST_CARD - 26, height: MOST_HEIGHT });
  assert.equal(cut, true);
});

test("before it is drawn the card has its least width", () => {
  assert.deepEqual(shownOnCard(null), {
    card: LEAST_CARD,
    shown: null,
    cut: false,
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
