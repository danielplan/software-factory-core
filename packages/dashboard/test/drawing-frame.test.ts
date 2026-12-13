import assert from "node:assert/strict";
import { test } from "node:test";

import { frameDocument } from "../src/extensions/explorations/board/drawing-frame.ts";
import { widthOf } from "../src/extensions/explorations/board/nodes.ts";
import type { Thing } from "../src/extensions/explorations/board/nodes.ts";

// A drawing in HTML is shown in a frame that loads nothing from outside, with
// the product's look to borrow and its open spots marked quietly.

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
