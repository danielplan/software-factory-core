import assert from "node:assert/strict";
import { test } from "node:test";

import { drawingSchema } from "@software-factory/core";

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
// refuses what is not a drawing: scripts, the network, sentences.

const orders = `<div style="padding:8px;border:1px solid var(--line);border-radius:var(--radius)">
  <b>Orders</b><span>Order #12</span><span>2 cakes</span>
  <button>Ready</button>
  <div data-open="Delivery time">Ready at</div>
</div>`;

test("a drawing goes on the board, the team answers it, and Doodle hears it at once", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "draw",
          {
            kind: "html",
            title: " Marking ready ",
            html: orders,
            from: "idea",
          },
        ],
      ],
      reply: "I drew it. When does the text go?",
    },
    {
      calls: [
        [
          "draw",
          {
            kind: "html",
            id: "drawing-1",
            html: orders.replace("Ready at", "Ready by"),
          },
        ],
      ],
      reply: "Changed it.",
    },
  ]);
  try {
    assert.equal((await factory.press("/start", { id: "X-3" })).status, 200);
    const started = await factory.settled("X-3");
    const drawing = started.board.things.find((t) => t.kind === "drawing");
    assert.ok(drawing?.kind === "drawing");
    assert.equal(drawing.title, "Marking ready");
    assert.equal(drawing.drawing.form, "html");

    const answered = await factory.press("/board", {
      id: "X-3",
      do: {
        act: "react",
        id: "drawing-1",
        reaction: "change",
        words: "say when it is ready",
      },
    });
    assert.equal(answered.status, 200);
    const after = await factory.settled("X-3");
    const asked = factory.seen.at(-1)?.prompt ?? "";
    assert.match(asked, /On “Marking ready”: say when it is ready/);
    assert.match(
      asked,
      /Marking ready \(html\): Orders \| Order #12 \| 2 cakes \| Ready \| Ready at \[OPEN: Delivery time\] The team said: change\./,
    );
    const redrawn = after.board.things.find((t) => t.id === "drawing-1");
    assert.ok(redrawn?.kind === "drawing");
    assert.equal(redrawn.reaction, undefined);
    assert.ok(
      redrawn.drawing.form === "html" &&
        redrawn.drawing.html.includes("Ready by"),
    );
    assert.equal(
      after.board.things.filter((t) => t.kind === "drawing").length,
      1,
    );
  } finally {
    await factory.close();
  }
});

test("a diagram of how bigger parts connect is Mermaid, changed in place; a drawing is not changed as one", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "draw",
          {
            kind: "mermaid",
            title: "Parts",
            diagram: "flowchart TD\n  A[Shop] --> B[Text service]",
          },
        ],
        [
          "draw",
          {
            kind: "mermaid",
            id: "diagram-1",
            diagram: "flowchart TD\n  A[Shop] --> B[Queue] --> C[Text service]",
          },
        ],
        ["draw", { kind: "html", title: "Screen", html: orders }],
        [
          "draw",
          {
            kind: "mermaid",
            id: "drawing-1",
            diagram: "flowchart TD\n A --> B",
          },
        ],
      ],
      reply: "Drawn.",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    const done = await factory.settled("X-3");
    const diagrams = done.board.things.filter((t) => t.kind === "diagram");
    assert.equal(diagrams.length, 1);
    assert.ok(
      diagrams[0]?.kind === "diagram" && diagrams[0].diagram.includes("Queue"),
    );
    assert.match(factory.answers[0]?.[3] ?? "", /drawing-1 is not a diagram/);
  } finally {
    await factory.close();
  }
});

test("the draw tool refuses sentences, scripts and the network, with why", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "draw",
          {
            kind: "html",
            title: "Too wordy",
            html: "<p>The customer receives a text message once the order is ready for pickup at the shop.</p>",
          },
        ],
        [
          "draw",
          {
            kind: "html",
            title: "Script",
            html: "<div>Hi</div><script type='text/javascript'>x()</script>",
          },
        ],
        [
          "draw",
          {
            kind: "html",
            title: "Network",
            html: '<img src="https://example.com/a.png">',
          },
        ],
        ["draw", { kind: "html", title: "Nothing" }],
      ],
      reply: "Hm.",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    const done = await factory.settled("X-3");
    assert.ok(!done.board.things.some((t) => t.kind === "drawing"));
    const [sentence, script, network, nothing] = factory.answers[0] ?? [];
    assert.match(sentence ?? "", /is a sentence: a drawing has short labels/);
    assert.match(script ?? "", /holds no script/);
    assert.match(network ?? "", /holds no web address/);
    assert.match(nothing ?? "", /needs its html/);
  } finally {
    await factory.close();
  }
});

test("what a drawing may hold: short labels, no scripts or network, a few words per open spot", () => {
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
  ])
    assert.throws(() => checkHtml(bad), Error, bad);
  assert.throws(() => checkHtml("  "), /html is empty/);
  assert.throws(
    () => checkHtml("<div>" + "<i>word</i>".repeat(100) + "</div>"),
    /at most 90/,
  );
  assert.throws(
    () => checkHtml('<div data-open="' + "x".repeat(41) + '">Ready</div>'),
    /never the question/,
  );
  assert.throws(() => checkHtml(`<p>${"x".repeat(13000)}</p>`), /too big/);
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
