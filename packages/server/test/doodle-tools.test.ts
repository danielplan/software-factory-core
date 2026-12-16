import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board } from "@software-factory/core";

import { drawnLikeTheProduct } from "../src/extensions/explorations/talk-things.ts";
import { builtAct } from "../src/extensions/explorations/hand-off-tool.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// Doodle's tools enforce the rules, so its guide does not have to say them:
// each refuses with a short reason (card #466).

const ways = [
  { name: "A page that says so", means: "Right after paying" },
  { name: "A text message", means: "Arrives a bit later" },
];
const choice = { title: "How do guests know?", ways };

test("a choice: one open at a time, two or three ways, each with its line", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        ["choice", choice],
        ["choice", { ...choice, title: "A second one" }],
        ["decide", { id: "choice-1", way: "a" }],
        [
          "choice",
          {
            title: "Four ways",
            ways: [...ways, ...ways].map((one, at) => ({
              ...one,
              name: `Way ${String(at)}`,
            })),
          },
        ],
        ["choice", { title: "One way", ways: ways.slice(0, 1) }],
        [
          "choice",
          { title: "No line", ways: [ways[0], { name: "A text message" }] },
        ],
        ["choice", { ways }],
        ["choice", { ...choice, title: "Next", recommended: "B" }],
      ],
      reply: "Two ways.",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    const done = await factory.settled("X-3");
    const [first, second, decided, four, one, bare, untitled, next] =
      factory.answers[0] ?? [];
    assert.match(first ?? "", /Added choice-1/);
    assert.match(second ?? "", /choice-1 is still open: one choice at a time/);
    assert.match(decided ?? "", /Chose A on choice-1/);
    assert.match(four ?? "", /2 or 3 ways, not 4/);
    assert.match(one ?? "", /2 or 3 ways, not 1/);
    assert.match(
      bare ?? "",
      /Way B \(A text message\) needs one line of what it means for the product/,
    );
    assert.match(untitled ?? "", /needs its question/);
    assert.match(next ?? "", /Added choice-2/);
    const choices = done.board.things.filter((t) => t.kind === "choice");
    assert.equal(choices.length, 2);
    assert.equal(
      choices[0]?.kind === "choice" && choices[0].options[0]?.difference,
      "Right after paying",
    );
  } finally {
    await factory.close();
  }
});

test("a choice changed by its id keeps its other ways; taking ways off may not leave fewer than two", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "choice",
          {
            ...choice,
            ways: [...ways, { name: "An email", means: "Slowest" }],
          },
        ],
        ["choice", { id: "choice-1", title: "How do they know?" }],
        ["choice", { id: "choice-1", removeWays: ["B", "C"] }],
        ["choice", { id: "choice-1", removeWays: ["C"], recommended: "A" }],
      ],
      reply: "Done.",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    const done = await factory.settled("X-3");
    const [, titled, tooFew, removed] = factory.answers[0] ?? [];
    assert.match(titled ?? "", /Changed choice-1/);
    assert.match(tooFew ?? "", /2 or 3 ways, not 1/);
    assert.match(removed ?? "", /Changed choice-1/);
    const changed = done.board.things.find((t) => t.id === "choice-1");
    assert.ok(changed?.kind === "choice");
    assert.equal(changed.title, "How do they know?");
    assert.deepEqual(
      changed.options.map((o) => o.key),
      ["A", "B"],
    );
    assert.equal(changed.recommended, "A");
  } finally {
    await factory.close();
  }
});

test("decide records the team's answer in each way a choice is answered", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        ["choice", { ...choice, mode: "several" }],
        ["decide", { id: "choice-1", way: "A" }],
        ["decide", { id: "choice-1", picked: ["a", "b"] }],
        ["choice", { ...choice, title: "When", mode: "scope" }],
        ["decide", { id: "choice-2", scope: { A: "now", B: "later" } }],
        ["decide", { id: "choice-2", way: null }],
      ],
      reply: "Noted.",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    await factory.settled("X-3");
    const [, one, picked, , scoped] = factory.answers[0] ?? [];
    // Answered several: "way" does choose, but picked is the answer.
    assert.match(one ?? "", /Chose A on choice-1/);
    assert.match(picked ?? "", /Answered choice-1: ticked A/);
    assert.match(scoped ?? "", /Answered choice-2: now/);
  } finally {
    await factory.close();
  }
});

test("the question box: one per answer, asked last, ready only with no choice open", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        ["choice", choice],
        [
          "ask",
          {
            kind: "ready",
            lines: ["A page says it worked", "A text follows"],
          },
        ],
        ["decide", { id: "choice-1", way: "A" }],
        [
          "ask",
          {
            kind: "answers",
            question: "Who pays?",
            chips: [{ label: "The guest" }, { label: "The shop" }],
          },
        ],
        [
          "ask",
          {
            kind: "ready",
            lines: ["A page says it worked", "A text follows"],
          },
        ],
        ["draw", { kind: "html", title: "Late", html: "<b>Late</b>" }],
        ["plan", { area: "product", lines: [{ text: "Late" }] }],
        ["look_at_board", {}],
      ],
      reply: "Who pays?",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    const done = await factory.settled("X-3");
    const [, open, , asked, second, late, planned, looked] =
      factory.answers[0] ?? [];
    assert.match(
      open ?? "",
      /choice-1 is still open: the team decides it on the board first/,
    );
    assert.match(asked ?? "", /It shows under your answer, to tap/);
    assert.match(second ?? "", /One question per answer, and it is asked last/);
    assert.match(late ?? "", /the question comes last/);
    assert.match(planned ?? "", /the question comes last/);
    assert.match(looked ?? "", /Things:/);
    assert.ok(!done.board.things.some((t) => t.kind === "drawing"));
    const ask = done.talk.messages.at(-1)?.ask;
    assert.ok(ask?.kind === "answers");
    assert.equal(ask.chips.length, 2);
  } finally {
    await factory.close();
  }
});

test("answers allow two or three taps, of any length", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "ask",
          {
            kind: "answers",
            question: "Who?",
            chips: [
              { label: "A" },
              { label: "B" },
              { label: "C" },
              { label: "D" },
            ],
          },
        ],
        [
          "ask",
          {
            kind: "answers",
            question: "Who?",
            chips: [{ label: "x".repeat(300) }, { label: "B" }],
          },
        ],
      ],
      reply: "Hm.",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    await factory.settled("X-3");
    const [many, long] = factory.answers[0] ?? [];
    assert.match(many ?? "", /2 to 3 short answers/);
    assert.doesNotMatch(long ?? "", /Too big|letters|too_big|error/i);
  } finally {
    await factory.close();
  }
});

test("the plan: decided or proposed lines with why; the estimate's answer carries past builds and the team's limit", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "plan",
          {
            area: "product",
            lines: [
              { text: "Guests see a page after paying", decided: true },
              { text: "A text goes out too", why: "guests like proof" },
            ],
          },
        ],
        ["plan", { estimate: { low: 20, high: 40, like: [12] } }],
        ["plan", { area: "tech", lines: [{ id: "l-9", text: "x" }] }],
        ["plan", {}],
      ],
      reply: "Noted.",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    await factory.settled("X-3");
    const [lines, estimated, refused, read] = factory.answers[0] ?? [];
    assert.match(lines ?? "", /l-1 \(agreed\): Guests see a page after paying/);
    assert.match(lines ?? "", /l-2 \(DOODLE'S IDEA.*why: guests like proof\)/);
    // No estimate yet: the answer carries what to estimate by.
    assert.match(lines ?? "", /limit for one card/);
    assert.match(estimated ?? "", /Estimate: 20-40 minutes/);
    assert.match(estimated ?? "", /limit for one card/);
    assert.match(refused ?? "", /Tech has no line l-9/);
    // Once estimated, a plain read does not repeat them.
    assert.doesNotMatch(read ?? "", /limit for one card/);
    assert.deepEqual(factory.store.card("X-3")?.estimate, {
      low: 20,
      high: 40,
      like: [12],
    });
  } finally {
    await factory.close();
  }
});

test("hand_off is refused while a choice is open, and the plan alone never holds it back", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        ["choice", choice],
        ["hand_off", {}],
      ],
      reply: "Not yet.",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    await factory.settled("X-3");
    assert.match(
      factory.answers[0]?.[1] ?? "",
      /choice-1 is still open: the team decides it on the board first/,
    );
  } finally {
    await factory.close();
  }
});

test("arrange: an arrow, a group or a point, exactly one at a time", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        ["draw", { kind: "html", title: "One", html: "<b>One</b>" }],
        ["draw", { kind: "html", title: "Two", html: "<b>Two</b>" }],
        [
          "arrange",
          { arrow: { from: "drawing-1", to: "drawing-2", label: "then" } },
        ],
        [
          "arrange",
          { group: { title: " Flow ", ids: ["drawing-1", "drawing-2"] } },
        ],
        ["arrange", { point: "drawing-2" }],
        ["arrange", {}],
        [
          "arrange",
          { point: "drawing-2", arrow: { from: "drawing-1", to: "drawing-2" } },
        ],
        [
          "arrange",
          { arrow: { from: "drawing-1", to: "drawing-2", off: true } },
        ],
      ],
      reply: "Arranged.",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    const done = await factory.settled("X-3");
    const [, , arrow, group, point, none, both, off] = factory.answers[0] ?? [];
    assert.match(arrow ?? "", /Linked drawing-1 → drawing-2/);
    assert.match(group ?? "", /Flow/);
    assert.equal(point, "Pointing at drawing-2.");
    assert.match(none ?? "", /Give one of arrow, group or point/);
    assert.match(both ?? "", /Give one of arrow, group or point/);
    assert.match(off ?? "", /Unlinked/);
    assert.deepEqual(done.board.links, []);
    assert.deepEqual(done.talk.pointed, { thing: "drawing-2", times: 1 });
  } finally {
    await factory.close();
  }
});

test("hand_off agrees the prototype on the board first, with its variant when one is named", () => {
  const fresh = { agreed: false, place: null, by: "kobold" as const };
  const proto = (key: string, agreed = false) => ({
    ...fresh,
    agreed,
    id: `prototype-${key.toLowerCase()}`,
    kind: "prototype" as const,
    key,
    name: key,
    difference: "x",
    branch: `proto/X-1-${key.toLowerCase()}`,
    tests: [],
  });
  const board = (...things: ReturnType<typeof proto>[]) =>
    ({ things, links: [] }) as unknown as Board;
  assert.deepEqual(builtAct(board(proto("A")), "b"), {
    act: "agree",
    id: "prototype-a",
    agreed: true,
    variant: "B",
  });
  assert.deepEqual(builtAct(board(proto("A"), proto("B", true)), "c"), {
    act: "agree",
    id: "prototype-b",
    agreed: true,
    variant: "C",
  });
  // Without a variant named, the one shown is built; the newest prototype
  // when none is agreed; no prototype is no condition.
  assert.deepEqual(builtAct(board(proto("A"), proto("B"))), {
    act: "agree",
    id: "prototype-b",
    agreed: true,
  });
  assert.equal(builtAct(board()), null);
});

test("a drawing in HTML keeps the product's look with it; other acts and a product with none stay as they are", () => {
  const html = {
    act: "drawing" as const,
    title: "Order",
    drawing: { form: "html" as const, html: "<b>x</b>" },
  };
  const made = drawnLikeTheProduct(html, { "--brand": "#0a7" });
  const drawing = "drawing" in made ? made.drawing : undefined;
  assert.deepEqual(drawing?.form === "html" && drawing.tokens, {
    "--brand": "#0a7",
  });
  assert.equal(drawnLikeTheProduct(html, {}), html);
  const note = { act: "remove" as const, id: "drawing-1" };
  assert.equal(drawnLikeTheProduct(note, { "--brand": "#0a7" }), note);
});
