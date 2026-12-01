import assert from "node:assert/strict";
import { test } from "node:test";

import { FIT_PAD, READABLE_ZOOM, fittedView } from "../src/lib/board-view.ts";

test("a small board is centred at full size, clear of the toolbar", () => {
  const view = fittedView({ x: 0, y: 0, width: 400, height: 200 }, 1000, 800);
  assert.equal(view.zoom, 1);
  assert.equal(view.x, 300);
  // Centred in the height above the toolbar's room.
  assert.equal(
    view.y,
    FIT_PAD.side + (800 - FIT_PAD.side - FIT_PAD.bottom - 200) / 2,
  );
});

test("a board that fits at a readable zoom is shown whole", () => {
  const view = fittedView(
    { x: 100, y: 50, width: 1200, height: 600 },
    1000,
    800,
  );
  assert.ok(view.zoom >= READABLE_ZOOM && view.zoom < 1);
  // Its bottom edge stays above the toolbar.
  assert.ok(view.y + (50 + 600) * view.zoom <= 800 - FIT_PAD.bottom + 0.001);
});

test("a board too big to read opens readable on its top-left corner", () => {
  const view = fittedView(
    { x: 40, y: 20, width: 4000, height: 3000 },
    1000,
    800,
  );
  assert.equal(view.zoom, READABLE_ZOOM);
  assert.equal(view.x, FIT_PAD.side - 40 * READABLE_ZOOM);
  assert.equal(view.y, FIT_PAD.side - 20 * READABLE_ZOOM);
});
