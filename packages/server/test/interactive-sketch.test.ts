import assert from "node:assert/strict";
import { test } from "node:test";

import { frameDocument, interactiveDocument } from "@software-factory/core";

import { checkHtml } from "../src/extensions/explorations/drawing-html.ts";
import { browserOr } from "./sketch-browser.ts";

// Controls made on demand (decision 0110): a sketch with its own script, kept
// apart from everything, answered only by Send.

const SLIDER = `<div data-control><label>Reminders <input id="n" type="range" min="1" max="6"></label></div><div id="rows"></div>
<script>const n=document.getElementById("n");if(kobble.state)n.value=kobble.state.n;n.oninput=()=>kobble.answer(n.value+" reminders",{n:n.value})</script>`;

test("an interactive sketch may hold its own script and handlers, and still nothing that reaches out", () => {
  assert.equal(checkHtml(SLIDER, true), SLIDER);
  assert.ok(
    checkHtml(`<b onclick="kobble.answer('B', kobble.state)">B</b>`, true),
  );
  // One that would start over after a reload is refused.
  assert.throws(
    () => checkHtml("<script>kobble.answer('5', 5)</script>", true),
    /kobble\.state/,
  );
  assert.throws(() => checkHtml(SLIDER), /no script/);
  for (const reach of [
    '<script src="x.js"></script>',
    '<script src="https://a.example/x.js"></script>',
    '<img src="https://a.example/x.png">',
    '<iframe srcdoc="x"></iframe>',
    '<a href="https://a.example/">A</a>',
    "<form><button>B</button></form>",
    "<style>@import 'x'</style>",
  ])
    assert.throws(() => checkHtml(reach, true), /drawing/i, reach);
});

test("its frame runs scripts apart: no same origin, nothing loaded, no address to leave for", () => {
  const doc = interactiveDocument(
    SLIDER,
    {},
    {
      state: '{"n":"3"}',
      says: true,
      width: 454,
      notes: {
        new: "New: {label}",
        here: "Look here: {label}",
        open: "? {label}",
        hidden: false,
      },
    },
  );
  assert.match(doc, /sandbox="allow-scripts"/);
  assert.doesNotMatch(doc, /allow-same-origin/);
  assert.match(doc, /frame-src 'none'/);
  assert.match(doc, /default-src 'none'/);
  // The sketch's script is not broken apart for its words.
  assert.ok(!frameDocument(SLIDER).includes("\u200B"));
});

// In a real browser: the errors the sketch's frame tells the board of.
test("a script error stops a sketch; a resize the browser could not tell of in time does not", async (t) => {
  const browser = await browserOr(t);
  if (!browser) return;
  try {
    const page = await browser.newPage();
    await page.addInitScript(`if (window === top) {
      window.told = [];
      addEventListener("message", (e) => {
        if (e.source === window && e.data.type === "failed") window.told.push(e.data.error);
      });
    }`);
    const report = [
      "ResizeObserver loop completed with undelivered notifications.",
      "ResizeObserver loop limit exceeded",
      "broken",
    ]
      .map((one) => `dispatchEvent(new ErrorEvent("error",{message:"${one}"}))`)
      .join(";");
    const sketch = interactiveDocument(
      `<p>A sketch</p><script>kobble.state;${report}</script>`,
      {},
      {
        state: "null",
        says: false,
        width: 454,
        notes: { new: "", here: "", open: "", hidden: false },
      },
    );
    await page.route("http://board.test/", (route) =>
      route.fulfill({ contentType: "text/html", body: sketch }),
    );
    await page.goto("http://board.test/");
    await page.waitForFunction("window.told.includes('broken')");
    assert.deepEqual(await page.evaluate("window.told"), ["broken"]);
  } finally {
    await browser.close();
  }
});
