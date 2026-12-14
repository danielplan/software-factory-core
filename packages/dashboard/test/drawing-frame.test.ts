import assert from "node:assert/strict";
import { test } from "node:test";

import {
  fitScale,
  frameDocument,
  spotsWithAnswers,
} from "../src/extensions/explorations/board/drawing-frame.ts";
import { widthOf } from "../src/extensions/explorations/board/nodes.ts";
import type { Thing } from "../src/extensions/explorations/board/nodes.ts";

// A drawing in HTML is shown in a frame that loads nothing from outside, with
// the product's look to borrow and its open spots marked quietly.

test("the product's own tokens are there too, and a value that could break out is left out", () => {
  const doc = frameDocument("<i>x</i>", {
    "--brand": "#0a7",
    "--bad": "red;} body{display:none",
    "--loads": "url(https://a.example/x)",
    "not a name": "1px",
  });
  assert.match(doc, /--brand:#0a7/);
  for (const left of ["--bad", "--loads", "not a name"])
    assert.doesNotMatch(doc, new RegExp(left));
});

test("the frame holds the drawing, the product's look, a policy that loads nothing and the mark for an open spot", () => {
  const html = '<div data-open="Delivery time">Ready at</div>';
  const doc = frameDocument(html);
  assert.ok(doc.includes(`<body>${html}</body>`));
  for (const token of [
    "--bg",
    "--surface",
    "--text",
    "--muted",
    "--accent",
    "--line",
    "--radius",
    "--font",
  ])
    assert.match(doc, new RegExp(`${token}:`));
  assert.match(doc, /Content-Security-Policy" content="default-src 'none'/);
  assert.doesNotMatch(doc, /<script/i);
  assert.match(doc, /\[data-open\]::after\{content:attr\(data-open\)/);
});

test("a drawing in HTML has a width of its own; a row of screens is as wide as its devices", () => {
  const drawing = (drawing: object) =>
    ({ kind: "drawing", drawing }) as unknown as Thing;
  assert.equal(widthOf(drawing({ form: "html", html: "<b>x</b>" })), 480);
  const screen = (device?: string) => ({
    screen: "Orders",
    parts: [],
    ...(device ? { device } : {}),
  });
  const phones = widthOf(
    drawing({ form: "screens", screens: [screen(), screen()] }),
  );
  const computers = widthOf(
    drawing({
      form: "screens",
      screens: [screen("desktop"), screen("desktop")],
    }),
  );
  assert.equal(phones, 28 + 2 * 220 + 72);
  assert.equal(computers, 28 + 2 * 300 + 72);
});

test("an open spot's answers are read from data-choices, in the drawing's order", () => {
  const html = `<div data-open="When" data-choices="Morning|Evening">x</div><p data-open="Who">y</p><span data-choices='A|B' data-open='Where'>z</span>`;
  assert.deepEqual(spotsWithAnswers(html), [
    { open: "When", choices: ["Morning", "Evening"] },
    { open: "Where", choices: ["A", "B"] },
  ]);
});

// A sketch never scrolls: one wider than its frame is scaled down to fit.

test("the frame never scrolls, whatever the drawing holds", () => {
  const doc = frameDocument('<div style="width:1200px">wide</div>');
  assert.match(doc, /html,body\{[^}]*overflow:hidden/);
});

test("a sketch wider than its frame is scaled down to the frame's width, one that fits is left as it is", () => {
  assert.equal(fitScale(1200, 400), 1 / 3);
  assert.equal(fitScale(400, 400), 1);
  assert.equal(fitScale(300, 400), 1);
});

test("a frame or sketch without a size yet is not scaled", () => {
  assert.equal(fitScale(0, 400), 1);
  assert.equal(fitScale(1200, 0), 1);
});
