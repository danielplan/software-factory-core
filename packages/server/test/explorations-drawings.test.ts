import assert from "node:assert/strict";
import { test } from "node:test";

import { drawingSchema, HTML_DRAWING_MAX } from "@software-factory/core";

import {
  checkHtml,
  labelsOf,
  openSpots,
} from "../src/extensions/explorations/drawing-html.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// Drawings: Doodle draws freely in HTML or SVG (a screen, a flow, a scene, a
// chart), in seconds, instead of a prototype, or a Mermaid diagram of how
// bigger parts connect. The team answers each with Looks right or a comment,
// said in the conversation at once; a redraw is answered again. The tool
// refuses what is not safe to show: scripts, frames, the network. Its words are
// never counted.

const orders = `<div style="padding:8px;border:1px solid var(--line);border-radius:var(--radius)">
  <b>Orders</b><span>Order #12</span><span>2 cakes</span>
  <button>Ready</button>
  <div data-open="Delivery time">Ready at</div>
</div>`;

test("what a drawing may hold: any words, inline icons, no scripts, frames or network", () => {
  assert.equal(
    checkHtml("<svg><text>Day 7</text></svg>"),
    "<svg><text>Day 7</text></svg>",
  );
  // The namespace every SVG declares is not an address.
  assert.ok(
    checkHtml(
      '<svg xmlns="http://www.w3.org/2000/svg"><rect/><text>Hi</text></svg>',
    ),
  );
  assert.ok(checkHtml('<img src="data:image/png;base64,AAAA"><i>Photo</i>'));
  assert.ok(checkHtml('<a href="#next">Next</a>'));
  // An icon drawn inline, with shapes alone, is a drawing like any other.
  assert.ok(
    checkHtml(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"><path d="M5 12l5 5L20 7"/><circle cx="12" cy="12" r="9"/></svg><b>Done</b>',
    ),
  );
  // No limit on words: a long label, many words, a long open spot and answers.
  const words = "word ".repeat(200).trim();
  assert.ok(checkHtml(`<div><p>${words}</p><i>${"x".repeat(300)}</i></div>`));
  assert.ok(checkHtml("<div>" + "<i>word</i>".repeat(100) + "</div>"));
  assert.ok(checkHtml(`<div data-open="${"x".repeat(80)}">Ready</div>`));
  assert.ok(
    checkHtml(
      `<div data-open="When" data-choices="${"y".repeat(80)}|Evening">x</div>`,
    ),
  );
  for (const bad of [
    "<script>x()</script>",
    '<div onclick="x()">Hi</div>',
    '<a href="javascript:x()">Hi</a>',
    '<iframe src="#a"></iframe>',
    '<link rel="stylesheet" href="#a">',
    "<style>@import 'a.css'</style>",
    '<div style="background:url(https://a.example/b.png)">Hi</div>',
    '<a href="/orders">Orders</a>',
    "<div>See //cdn.example.com</div>",
    // An icon linked from a web address, or an icon font, is no inline icon.
    '<img src="https://icons.example/check.svg">',
    '<svg><image href="https://icons.example/check.svg"/></svg>',
    '<svg><use href="https://icons.example/sprite.svg#check"/></svg>',
    "<style>@font-face{src:url(https://icons.example/i.woff)}</style><i>x</i>",
  ])
    assert.throws(() => checkHtml(bad), Error, bad);
  assert.throws(() => checkHtml("  "), /html is empty/);
  assert.throws(
    () => checkHtml(`<p>${"x".repeat(HTML_DRAWING_MAX + 1)}</p>`),
    /too big/,
  );
  assert.deepEqual(
    labelsOf("<style>a{}</style><!-- x --><b>A &amp; B</b> <i>C</i>"),
    ["A & B", "C"],
  );
  assert.deepEqual(openSpots(orders), ["Delivery time"]);
});

test("older boards keep their fixed drawing forms: they read and render as before", async () => {
  const factory = await explorationsFactory([
    { calls: [], reply: "Back to the timeline." },
  ]);
  try {
    const old = {
      form: "timeline",
      points: [
        { at: "Day 0", text: "Invoice sent" },
        { at: "Day 7", text: "Friendly reminder", stressed: true },
      ],
    };
    assert.ok(drawingSchema.safeParse(old).success);
    const board = factory.store.board("X-3");
    factory.store.saveBoard("X-3", {
      ...board,
      things: [
        ...board.things,
        {
          id: "drawing-1",
          kind: "drawing",
          title: "When reminders go",
          drawing: drawingSchema.parse(old),
          agreed: false,
          place: null,
          by: "kobold",
        },
      ],
    });
    await factory.press("/say", { id: "X-3", text: "Show me" });
    await factory.settled("X-3");
    assert.match(
      factory.seen.at(-1)?.prompt ?? "",
      /When reminders go \(timeline\): Day 0: Invoice sent \/ Day 7: Friendly reminder/,
    );
  } finally {
    await factory.close();
  }
});
