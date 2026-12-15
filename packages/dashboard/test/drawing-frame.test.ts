import assert from "node:assert/strict";
import { test } from "node:test";

import {
  fitScale,
  frameDocument,
  spotsWithAnswers,
  watchSays,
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

test("the frame shows that a spot can be pressed: a pointer, an accent tint on hover, a check once said", () => {
  const doc = frameDocument('<b data-say="We go with B">B</b>');
  assert.match(doc, /\[data-say\]\{[^}]*cursor:pointer/);
  assert.match(doc, /\[data-say\]:hover\{[^}]*var\(--accent\)/);
  assert.match(doc, /\[data-say\]\[data-said\]::after/);
});

test("the check of a said spot sits beside its label, in the flow, never over it", () => {
  const doc = frameDocument('<b data-say="We go with B">B</b>');
  const check = /\[data-say\]\[data-said\]::after\{([^}]*)\}/.exec(doc)?.[1];
  assert.ok(check, "the check has a rule");
  assert.doesNotMatch(check, /position:\s*absolute/);
  assert.match(check, /margin-left/);
  assert.doesNotMatch(doc, /\[data-said\]::before/);
});

test("a sketch that is not clickable (a way waiting for its pick) shows no pointer, hover or check on its spots", () => {
  const doc = frameDocument('<b data-say="We go with B">B</b>', {}, false);
  assert.doesNotMatch(doc, /\[data-say\]/);
  assert.doesNotMatch(doc, /cursor:pointer/);
  assert.ok(doc.includes('<b data-say="We go with B">B</b>'));
});
