import assert from "node:assert/strict";
import { test } from "node:test";

import {
  checkHtml,
  spotAnswers,
} from "../src/extensions/explorations/drawing-html.ts";
import { waysWaiting } from "../src/extensions/explorations/drawings.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// What the team does with a drawing besides Looks right: tap an open spot's
// answers under it, and pick one of a few ways side by side (Pick this way),
// the others removed while nothing is asked in the chat.

test("an open spot's answer is tapped under the drawing and said to Doodle at once; only its own answers count", async () => {
  const overview = `<div><b>All projects</b><div data-open="What each card shows" data-choices="Builder state|Cards waiting">Shop app</div></div>`;
  const factory = await explorationsFactory([
    {
      calls: [["draw", { kind: "html", title: "Overview", html: overview }]],
      reply: "I sketched the overview.",
    },
    { calls: [], reply: "Builder state it is." },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    await factory.settled("X-3");
    const pick = (part: number, picked: string) =>
      factory.press("/board", {
        id: "X-3",
        do: { act: "part", id: "drawing-1", part, picked },
      });
    assert.equal((await pick(0, "Builder state")).status, 200);
    await factory.settled("X-3");
    assert.match(
      factory.seen.at(-1)?.prompt ?? "",
      /On “Overview”, “What each card shows”: Builder state\./,
    );
    assert.notEqual((await pick(0, "Something else")).status, 200);
    assert.notEqual((await pick(1, "Builder state")).status, 200);
  } finally {
    await factory.close();
  }
});

test("an open spot's answers are two to four, different and short", () => {
  const spot = (choices: string) =>
    `<div data-open="When" data-choices="${choices}">x</div>`;
  assert.deepEqual(spotAnswers(checkHtml(spot("Morning|Evening"))), [
    { open: "When", choices: ["Morning", "Evening"] },
  ]);
  for (const bad of ["Morning", "A|B|C|D|E", "A|A", `A|${"x".repeat(41)}`])
    assert.throws(() => checkHtml(spot(bad)), /different answers/);
});

const way = (
  title: string,
  letter: string,
): [string, Record<string, unknown>] => [
  "draw",
  {
    kind: "html",
    title,
    html: `<b>${title}</b>`,
    way: letter,
    caption: ["What happens.", "The trade-off."],
  },
];

test("ways side by side are picked on the board: the others are removed, and nothing is asked in the chat while they wait", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        way("A list", "A"),
        way("Tiles", "B"),
        [
          "ask",
          {
            kind: "answers",
            question: "Which way?",
            chips: [{ label: "A" }, { label: "B" }],
          },
        ],
      ],
      reply: "Two ways.",
    },
    { calls: [], reply: "Going on with the tiles." },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    const started = await factory.settled("X-3");
    assert.ok(!started.talk.messages.some((one) => one.ask));
    const picked = await factory.press("/board", {
      id: "X-3",
      do: { act: "pick-way", id: "drawing-2" },
    });
    assert.equal(picked.status, 200);
    const after = await factory.settled("X-3");
    const asked = factory.seen.at(-1)?.prompt ?? "";
    assert.match(asked, /I pick way B: Tiles\./);
    assert.match(asked, /Tiles \(way B, picked: work on this one\)/);
    assert.doesNotMatch(asked, /A list/);
    const ways = after.board.things.flatMap((one) =>
      one.kind === "drawing" ? [[one.way, one.reaction]] : [],
    );
    assert.deepEqual(ways, [["B", "yes"]]);
  } finally {
    await factory.close();
  }
});

test("up to four ways can open up side by side; a pick takes the others off with their arrows", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        way("One", "A"),
        way("Two", "B"),
        way("Three", "C"),
        way("Four", "D"),
        [
          "arrange",
          { arrow: { from: "drawing-1", to: "drawing-3", label: "then" } },
        ],
      ],
      reply: "Four ways.",
    },
    { calls: [], reply: "Going on with the third." },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    const started = await factory.settled("X-3");
    assert.deepEqual(
      started.board.things.flatMap((one) =>
        one.kind === "drawing" ? [one.way] : [],
      ),
      ["A", "B", "C", "D"],
    );
    await factory.press("/board", {
      id: "X-3",
      do: { act: "pick-way", id: "drawing-3" },
    });
    const after = await factory.settled("X-3");
    assert.deepEqual(
      after.board.things.flatMap((one) =>
        one.kind === "drawing" ? [one.id] : [],
      ),
      ["drawing-3"],
    );
    assert.deepEqual(after.board.links, []);
  } finally {
    await factory.close();
  }
});

test("a way picked earlier is the baseline, not one of the ways waiting: a new set of ways waits for its own pick", () => {
  const drawing = (id: string, extra: Record<string, unknown>) =>
    ({
      id,
      kind: "drawing",
      agreed: false,
      place: null,
      by: "kobold",
      title: id,
      drawing: { form: "html", html: "<b>x</b>" },
      ...extra,
    }) as never;
  const picked = drawing("drawing-1", { way: "B", reaction: "yes" });
  const board = (...more: unknown[]) =>
    ({ things: [picked, ...more], links: [] }) as never;
  assert.equal(waysWaiting(board()), null);
  assert.equal(waysWaiting(board(drawing("drawing-2", { way: "A" }))), null);
  assert.equal(
    waysWaiting(
      board(
        drawing("drawing-2", { way: "A" }),
        drawing("drawing-3", { way: "C" }),
      ),
    ),
    "the ways side by side",
  );
});
