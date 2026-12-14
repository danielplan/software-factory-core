import assert from "node:assert/strict";
import { test } from "node:test";

import {
  browserFit,
  deviceFit,
  firstSize,
  SIZE_WIDTH,
  sizesFor,
} from "../src/extensions/explorations/board/bigger-sizes.ts";

// Bigger shows a prototype on a real device's width, shrunk to fit the
// panel and never zoomed in; a computer's product offers four sizes and
// starts on a laptop, a phone product starts on a phone and offers a tablet.

test("a web product offers all four sizes and starts on a laptop", () => {
  assert.deepEqual(sizesFor("desktop"), [
    "phone",
    "tablet",
    "laptop",
    "desktop",
  ]);
  assert.equal(firstSize("desktop"), "laptop");
  assert.deepEqual(
    sizesFor("desktop").map((size) => SIZE_WIDTH[size]),
    [390, 768, 1280, 1440],
  );
});

test("a phone product offers a phone and a tablet and starts on the phone", () => {
  assert.deepEqual(sizesFor("phone"), ["phone", "tablet"]);
  assert.equal(firstSize("phone"), "phone");
});

test("a page is never shown above 100%", () => {
  const fit = browserFit(1280, { width: 3000, height: 2000 });
  assert.equal(fit.scale, 1);
  assert.equal(fit.page.width, 1280);
});

test("a page wider than the panel is shrunk to its width and fills its height", () => {
  const fit = browserFit(1440, { width: 720, height: 500 });
  assert.equal(fit.scale, 0.5);
  assert.equal(fit.page.width, 1440);
  // The page is laid out as tall as the room shows at that scale, less the
  // window's top bar.
  assert.equal(fit.page.height, (500 - fit.bar) / 0.5);
  assert.equal(fit.shown.width, 720);
  assert.equal(fit.shown.height, 500);
});

test("a narrow page keeps its width and fills the height at 100%", () => {
  const fit = browserFit(390, { width: 900, height: 600 });
  assert.equal(fit.scale, 1);
  assert.equal(fit.shown.width, 390);
  assert.equal(fit.page.height, 600 - fit.bar);
});

test("a device is shrunk to fit both ways, never zoomed in", () => {
  const roomy = deviceFit({ width: 390, height: 844 }, 6, {
    width: 2000,
    height: 2000,
  });
  assert.equal(roomy.scale, 1);
  assert.equal(roomy.shown.width, 390 + 12);
  const short = deviceFit({ width: 390, height: 844 }, 6, {
    width: 2000,
    height: 434,
  });
  assert.equal(short.scale, 0.5);
  assert.equal(short.shown.height, 422 + 12);
  const narrow = deviceFit({ width: 768, height: 1024 }, 6, {
    width: 396,
    height: 2000,
  });
  assert.equal(narrow.scale, 0.5);
});

test("nothing is shown until the room is measured", () => {
  assert.equal(browserFit(1280, { width: 0, height: 0 }).scale, 0);
  assert.equal(
    deviceFit({ width: 390, height: 844 }, 6, { width: 0, height: 0 }).scale,
    0,
  );
});
