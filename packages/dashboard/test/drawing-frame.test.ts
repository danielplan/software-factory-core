import assert from "node:assert/strict";
import { test } from "node:test";

import {
  fitScale,
  spotsWithAnswers,
  watchSays,
} from "../src/extensions/explorations/board/drawing-frame.ts";
import { widthOf } from "../src/extensions/explorations/board/nodes.ts";
import type { Thing } from "../src/extensions/explorations/board/nodes.ts";

// A drawing in HTML is shown in a frame that loads nothing from outside, with
// the product's look to borrow and its open spots marked quietly.

test("a drawing in HTML sizes its own card; a row of screens is as wide as its devices", () => {
  const drawing = (drawing: object) =>
    ({ kind: "drawing", drawing }) as unknown as Thing;
  assert.equal(widthOf(drawing({ form: "html", html: "<b>x</b>" })), undefined);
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

test("a sketch wider than its frame is scaled down to the frame's width, one that fits is left as it is", () => {
  assert.equal(fitScale(1200, 400), 1 / 3);
  assert.equal(fitScale(400, 400), 1);
  assert.equal(fitScale(300, 400), 1);
});

test("a frame or sketch without a size yet is not scaled", () => {
  assert.equal(fitScale(0, 400), 1);
  assert.equal(fitScale(1200, 0), 1);
});

// A spot of a sketch that says something (data-say): the page listens for
// clicks on the frame's document, the frame runs no code of its own.

type Listener = (event: { target: unknown; key?: string }) => void;

// A frame document with spots that say something; `click` is what a click on
// one thing in it does (a spot by its words, or anything else).
function framed(spots: Record<string, string>) {
  const listeners: Record<string, Listener[]> = {};
  const marked: string[] = [];
  const doc = {
    addEventListener(type: string, listener: Listener) {
      listeners[type] = [...(listeners[type] ?? []), listener];
    },
    removeEventListener(type: string, listener: Listener) {
      listeners[type] = (listeners[type] ?? []).filter((l) => l !== listener);
    },
    querySelectorAll: () => [],
  };
  const target = (name: string) => ({
    closest: () => {
      const say = spots[name];
      return say === undefined
        ? null
        : {
            dataset: { say },
            setAttribute: (attr: string) => marked.push(`${name}:${attr}`),
          };
    },
  });
  const click = (name: string) => {
    for (const l of listeners.click ?? []) l({ target: target(name) });
  };
  return { doc, click, marked, listeners };
}

test("a click on a spot that says something sends its words once and marks it; a click elsewhere sends nothing", () => {
  const { doc, click, marked } = framed({ B: "We go with B" });
  const said: string[] = [];
  watchSays(doc, (words) => said.push(words));
  click("somewhere else");
  assert.deepEqual(said, []);
  click("B");
  assert.deepEqual(said, ["We go with B"]);
  assert.deepEqual(marked, ["B:data-said"]);
});

test("a click on a spot with empty words, or on nothing, sends nothing; stopping watching takes the listener away", () => {
  const { doc, click, listeners } = framed({ blank: "  " });
  const said: string[] = [];
  const stop = watchSays(doc, (words) => said.push(words));
  click("blank");
  for (const l of listeners.click ?? []) l({ target: null });
  assert.deepEqual(said, []);
  stop();
  assert.equal(listeners.click?.length, 0);
});
