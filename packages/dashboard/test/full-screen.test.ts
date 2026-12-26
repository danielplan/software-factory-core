import assert from "node:assert/strict";
import { test } from "node:test";

import {
  firstScreen,
  fitDevice,
  screensFor,
} from "../src/extensions/explorations/board/full-screen-sizes.ts";
import { versionsOf } from "../src/extensions/explorations/board/full-screen-versions.ts";

test("a computer's product starts filling the window, a phone app in its phone", () => {
  assert.deepEqual(screensFor("desktop"), [
    "fit",
    "phone",
    "tablet",
    "laptop",
    "desktop",
  ]);
  assert.deepEqual(screensFor("phone"), ["phone", "tablet"]);
  assert.equal(firstScreen("desktop"), "fit");
  assert.equal(firstScreen("phone"), "phone");
});

test("a whole device is shrunk to fit, never enlarged; the tablet lies on its side", () => {
  const tablet = fitDevice("tablet", { width: 3000, height: 3000 });
  assert.equal(tablet.scale, 1);
  assert.deepEqual(tablet.page, { width: 1024, height: 768 });
  // The phone's status bar sits above the app, not over it.
  const phone = fitDevice("phone", { width: 3000, height: 3000 });
  assert.equal(phone.outer.height, 844 + phone.statusBar + 2 * phone.rim);
  // The laptop's base and the desktop's stand count when fitting.
  const laptop = fitDevice("laptop", { width: 700, height: 900 });
  assert.ok((1280 + 2 * 22 + 2 * 84) * laptop.scale <= 660);
  const desktop = fitDevice("desktop", { width: 1600, height: 500 });
  assert.ok((810 + 2 * 22 + 88) * desktop.scale <= 460);
});

const made = (commit: string, from?: string) => ({
  at: "2026-12-25T10:00:00Z",
  kind: from ? ("back" as const) : ("made" as const),
  commit,
  what: "x",
  ...(from ? { from } : {}),
});

test("one step back, and after it the version you came from", () => {
  assert.deepEqual(versionsOf([made("a")]), {
    number: 1,
    back: null,
    forward: null,
  });
  assert.deepEqual(versionsOf([made("a"), made("b")]), {
    number: 2,
    back: "a",
    forward: null,
  });
  // Went back to version 1: it says 1, and offers 2 again.
  assert.deepEqual(versionsOf([made("a"), made("b"), made("c", "a")]), {
    number: 1,
    back: null,
    forward: "b",
  });
  // Forward again: nothing newer is offered.
  assert.deepEqual(
    versionsOf([made("a"), made("b"), made("c", "a"), made("d", "b")]),
    { number: 2, back: "a", forward: null },
  );
});
