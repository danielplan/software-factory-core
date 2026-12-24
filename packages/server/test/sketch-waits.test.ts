import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";

import { KobbleStore } from "@software-factory/core";

import { drawAct } from "../src/extensions/explorations/draw-tool.ts";
import { pictureDrawings } from "../src/extensions/explorations/drawing-pictures.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// What the feature check of card #877 found wrong with interactive sketches.

// The pretend Claude reads a bare <word> in a call as a placeholder, so tags
// here carry an attribute.
const SKETCH = `<div data-control><label>Reminders <input id="n" type="range" min="1" max="6" value="3"></label></div><div id="rows"></div>
<script>const n=document.getElementById("n");if(kobble.state)n.value=kobble.state;n.oninput=()=>kobble.answer(n.value+" reminders",n.value)</script>`;

const draw = {
  kind: "html",
  title: "How many reminders?",
  html: SKETCH,
  interactive: true,
  starts: "3 reminders",
} as const;

const chips = {
  kind: "answers",
  question: "Should a confirmation wait too?",
  chips: [{ label: "Yes" }, { label: "No" }],
};

test("an interactive sketch says the answer it holds before it is touched, and a slider has a box of its own", () => {
  const made = drawAct(draw);
  assert.ok(made.act === "drawing" && made.drawing.form === "html");
  assert.equal(made.drawing.starts, "3 reminders");
  assert.throws(() => drawAct({ ...draw, starts: " " }), /starts/);
  // The box comes first and holds the control only: the screen is outside it.
  for (const html of [
    SKETCH.replace(" data-control", ""),
    `<div class="screen">${SKETCH}</div>`,
    SKETCH.replace(
      '</div><div id="rows"></div>',
      '<div id="rows"></div></div>',
    ),
  ])
    assert.throws(() => drawAct({ ...draw, html }), /data-control/);
});

test("a sketch nothing was sent from is the open question: no other is asked until it is answered", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        ["draw", { ...draw }],
        ["ask", chips],
      ],
      reply: "Try it.",
    },
    { calls: [["ask", chips]], reply: "Noted." },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "Quiet hours" });
    const first = await factory.settled("X-3");
    assert.equal(first.talk.messages.at(-1)?.ask, undefined);
    // Their own words settle it: the next question may be asked.
    await factory.press("/say", { id: "X-3", text: "Four will do" });
    const next = await factory.settled("X-3");
    assert.equal(next.talk.messages.at(-1)?.ask?.kind, "answers");
  } finally {
    await factory.close();
  }
});

test("a sketch drawn again keeps the answer sent, and stays one that can be sent again", async () => {
  const again = {
    ...draw,
    id: "drawing-1",
    html: `${SKETCH}<b class="new">New</b>`,
  };
  const factory = await explorationsFactory([
    {
      calls: [
        ["draw", { ...draw }],
        [
          "ask",
          { kind: "sketch", question: "How many?", shows: ["drawing-1"] },
        ],
      ],
      reply: "Try it.",
    },
    {
      calls: [
        ["draw", again],
        ["draw", { ...again, interactive: false, html: "<b>Still</b>" }],
      ],
      reply: "Redrawn.",
    },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "Reminders" });
    await factory.settled("X-3");
    await factory.press("/board", {
      id: "X-3",
      do: {
        act: "send",
        id: "drawing-1",
        words: "4 reminders",
        state: '"4"',
        picture: "<b>4 reminders</b>",
      },
    });
    const done = await factory.settled("X-3");
    const thing = done.board.things.find((one) => one.id === "drawing-1");
    assert.ok(thing?.kind === "drawing" && thing.drawing.form === "html");
    assert.match(thing.drawing.html, /class="new"/);
    assert.equal(thing.drawing.interactive, true);
    // The picture was of the drawing before: it goes, the answer stays.
    assert.deepEqual(thing.sent, { words: "4 reminders", state: '"4"' });
  } finally {
    await factory.close();
  }
});

test("the hand-off's picture of a sketch with no picture kept runs it, apart, in the state sent", async () => {
  const factory = await explorationsFactory([]);
  try {
    let page = "";
    await pictureDrawings({
      store: new KobbleStore(factory.root),
      exploration: "X-3",
      board: {
        things: [
          {
            id: "drawing-1",
            kind: "drawing",
            title: "How many?",
            by: "kobold",
            drawing: { form: "html", html: SKETCH, interactive: true },
            sent: { words: "4 reminders", state: '"4"' },
          },
        ],
        arrows: [],
        groups: [],
      } as never,
      photograph: (url, file) => {
        page = readFileSync(new URL(url), "utf8");
        writeFileSync(file, "PNG");
        return Promise.resolve();
      },
    });
    assert.match(page, /sandbox="allow-scripts"/);
    assert.doesNotMatch(page, /allow-same-origin/);
    assert.match(page, /frame-src 'none'/);
    assert.ok(page.includes(String.raw`\\\"4\\\"`), "the state sent");
  } finally {
    await factory.close();
  }
});

test("a second sketch is not drawn while one waits: each would block the other's question", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        ["draw", { ...draw }],
        ["draw", { ...draw, title: "Quiet hours" }],
        ["draw", { ...draw, id: "drawing-1", title: "How many?" }],
      ],
      reply: "Try it.",
    },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "Reminders" });
    const done = await factory.settled("X-3");
    const sketches = done.board.things.filter((one) => one.kind === "drawing");
    assert.deepEqual(
      sketches.map((one) => one.title),
      ["How many?"],
    );
  } finally {
    await factory.close();
  }
});
