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

test("a long answer of an open spot can be tapped too: no length refuses it", async () => {
  const long = "Morning, before the shop opens and the first customers arrive ";
  const answer = long.repeat(3).trim();
  const overview = `<div data-open="When" data-choices="${answer}|Evening">x</div>`;
  const factory = await explorationsFactory([
    {
      calls: [["draw", { kind: "html", title: "Overview", html: overview }]],
      reply: "I sketched it.",
    },
    { calls: [], reply: "Morning it is." },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    await factory.settled("X-3");
    const pressed = await factory.press("/board", {
      id: "X-3",
      do: { act: "part", id: "drawing-1", part: 0, picked: answer },
    });
    assert.equal(pressed.status, 200);
    await factory.settled("X-3");
  } finally {
    await factory.close();
  }
});

test("an open spot's answers are read whole: any number, any length", () => {
  const spot = (choices: string) =>
    `<div data-open="When" data-choices="${choices}">x</div>`;
  assert.deepEqual(spotAnswers(checkHtml(spot("Morning|Evening"))), [
    { open: "When", choices: ["Morning", "Evening"] },
  ]);
  const long = "x".repeat(200);
  assert.deepEqual(spotAnswers(checkHtml(spot(`A|${long}|C|D|E|F`))), [
    { open: "When", choices: ["A", long, "C", "D", "E", "F"] },
  ]);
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

// A drawing as the board keeps it, for the tests of what waits for a pick.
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

test("a way picked earlier is the baseline, not one of the ways waiting: a new set of ways waits for its own pick", () => {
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

test("a way is just its drawing: no caption field, none shown, and words go inside the sketch", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "draw",
          {
            kind: "html",
            title: "Offered",
            html: "<b>Offered after a visit</b><p>Calm, but one more step.</p>",
            way: "A",
            // Not a field any more: ignored when an old guide still sends it.
            caption: ["Offered, one tap.", "Calm, but one more step."],
          },
        ],
        way("Automatic", "B"),
      ],
      reply: "Two ways.",
    },
    { calls: [], reply: "Fine." },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    const started = await factory.settled("X-3");
    const [offered, automatic] = factory.answers[0] ?? [];
    assert.match(offered ?? "", /drawing-1/);
    assert.match(automatic ?? "", /drawing-2/);
    const drawings = started.board.things.flatMap((one) =>
      one.kind === "drawing" ? [one] : [],
    );
    assert.equal(drawings.length, 2);
    for (const one of drawings) assert.equal("caption" in one, false);
    await factory.press("/board", {
      id: "X-3",
      do: { act: "pick-way", id: "drawing-1" },
    });
    await factory.settled("X-3");
    const asked = factory.seen.at(-1)?.prompt ?? "";
    assert.match(asked, /\(way A, picked: work on this one\)/);
    assert.doesNotMatch(asked, /Offered, one tap/);
  } finally {
    await factory.close();
  }
});

test("a board kept with captions still opens: the old field is read, never written or shown", async () => {
  const factory = await explorationsFactory([{ calls: [], reply: "Hi." }]);
  try {
    const board = factory.store.board("X-3");
    factory.store.saveBoard("X-3", {
      ...board,
      things: [
        ...board.things,
        {
          id: "drawing-1",
          kind: "drawing",
          title: "Old way",
          drawing: { form: "html", html: "<b>x</b>" },
          way: "A",
          caption: ["One.", "Two."],
          agreed: false,
          place: null,
          by: "kobold",
        },
      ],
    });
    const kept = factory.store.board("X-3").things;
    assert.ok(kept.some((one) => one.id === "drawing-1"));
  } finally {
    await factory.close();
  }
});

// Card #621: technical ways (a pipeline, a data model, where the AI sits)
// stand beside the ways a person sees, and each set is picked on its own.

const technical = (
  title: string,
  letter: string,
): [string, Record<string, unknown>] => {
  const [tool, args] = way(title, letter);
  return [tool, { ...args, technical: true }];
};

test("technical ways stand beside product ways, each set picked on its own: a pick never takes the other set off the board", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        way("A list", "A"),
        way("Tiles", "B"),
        technical("Flat rows", "A"),
        technical("Codebook", "B"),
      ],
      reply: "Two ways to see it, two to build it.",
    },
    { calls: [], reply: "Tiles." },
    { calls: [], reply: "Codebook." },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    await factory.settled("X-3");
    const left = async (id: string) => {
      await factory.press("/board", { id: "X-3", do: { act: "pick-way", id } });
      const after = await factory.settled("X-3");
      return after.board.things.flatMap((one) =>
        one.kind === "drawing" ? [one.title] : [],
      );
    };
    assert.deepEqual(await left("drawing-2"), [
      "Tiles",
      "Flat rows",
      "Codebook",
    ]);
    assert.match(factory.seen.at(-1)?.prompt ?? "", /I pick way B: Tiles\./);
    assert.deepEqual(await left("drawing-4"), ["Tiles", "Codebook"]);
    assert.match(
      factory.seen.at(-1)?.prompt ?? "",
      /I pick the technical way B: Codebook\./,
    );
    assert.match(
      factory.seen.at(-1)?.prompt ?? "",
      /Codebook \(technical way B, picked: work on this one\)/,
    );
  } finally {
    await factory.close();
  }
});

test("each set of ways waits for its own pick: one way of each kind is not a pair", () => {
  const board = (...things: unknown[]) => ({ things, links: [] }) as never;
  assert.equal(
    waysWaiting(
      board(
        drawing("drawing-1", { way: "A" }),
        drawing("drawing-2", { way: "A", technical: true }),
      ),
    ),
    null,
  );
  assert.equal(
    waysWaiting(
      board(
        drawing("drawing-1", { way: "A", reaction: "yes" }),
        drawing("drawing-2", { way: "A", technical: true }),
        drawing("drawing-3", { way: "B", technical: true }),
      ),
    ),
    "the technical ways side by side",
  );
});
