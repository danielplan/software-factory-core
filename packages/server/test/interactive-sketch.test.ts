import assert from "node:assert/strict";
import { test } from "node:test";

import { frameDocument, interactiveDocument } from "@software-factory/core";

import { checkHtml } from "../src/extensions/explorations/drawing-html.ts";
import { explorationsFactory } from "./explorations-factory.ts";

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
      notes: { new: "New: {label}", open: "? {label}", hidden: false },
    },
  );
  assert.match(doc, /sandbox="allow-scripts"/);
  assert.doesNotMatch(doc, /allow-same-origin/);
  assert.match(doc, /frame-src 'none'/);
  assert.match(doc, /default-src 'none'/);
  // The sketch's script is not broken apart for its words.
  assert.ok(!frameDocument(SLIDER).includes("\u200B"));
});

test("Send keeps the answer and the state, answers the question once, and can be sent again", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "draw",
          {
            kind: "html",
            title: "How many reminders?",
            html: SLIDER,
            interactive: true,
            starts: "3 reminders",
          },
        ],
        [
          "ask",
          {
            kind: "sketch",
            question: "How many reminders before you call?",
            shows: ["drawing-1"],
          },
        ],
      ],
      reply: "Try it.",
    },
    { calls: [], reply: "Got it." },
    { calls: [], reply: "Changed." },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "Reminders" });
    const asked = await factory.settled("X-3");
    assert.equal(asked.talk.pointed?.thing, "drawing-1");
    assert.equal(asked.talk.messages.at(-1)?.ask?.kind, "sketch");
    const send = (words: string, n: string) =>
      factory.press("/board", {
        id: "X-3",
        do: {
          act: "send",
          id: "drawing-1",
          words,
          state: JSON.stringify({ n }),
          picture: '<b onclick="x()">5 reminders</b><script>x()</script>',
        },
      });
    await send("5 reminders", "5");
    await send("5 reminders", "5");
    let done = await factory.settled("X-3");
    const sketch = () => {
      const thing = done.board.things.find((one) => one.id === "drawing-1");
      assert.ok(thing?.kind === "drawing");
      return thing;
    };
    const yours = () =>
      done.talk.messages.filter((one) => one.from === "you").map((m) => m.text);
    assert.equal(sketch().sent?.words, "5 reminders");
    // The picture kept runs nothing.
    assert.doesNotMatch(sketch().sent?.html ?? "", /script|onclick/);
    assert.deepEqual(yours().slice(1), ["5 reminders"]);
    await send("6 reminders", "6");
    done = await factory.settled("X-3");
    assert.deepEqual(yours().slice(1), ["5 reminders", "6 reminders"]);
    const ask = done.talk.messages.find((one) => one.ask?.kind === "sketch");
    assert.deepEqual(ask?.ask?.answered, { picked: ["6 reminders"] });
    const tooLong = await send("x".repeat(400), "1");
    assert.equal(tooLong.status, 409);
  } finally {
    await factory.close();
  }
});
