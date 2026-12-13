import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, KobbleStore } from "@software-factory/core";

import type { Cards } from "../src/cards/cards.ts";
import {
  handOff,
  prototypeToHandOff,
} from "../src/extensions/explorations/actions.ts";
import { resultOf } from "../src/extensions/explorations/asks.ts";
import {
  cardText,
  EMPTY_CARD,
  planGap,
  writeLines,
} from "../src/extensions/explorations/card.ts";
import { cardWriter } from "../src/extensions/explorations/hand-off-now.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// "You decide" still shows what will be built (decision 0075): the plan's
// lines that would change what the person sees or gets (`shapes`), while
// only proposed, hold the hand-off until Doodle has shown them (with what
// the person will get) and the team pressed Looks right; the rest stays
// proposed and is never asked.

const none = { things: [], links: [] } as unknown as Board;

function planWith(...shaping: boolean[]) {
  let card = writeLines(EMPTY_CARD, "product", [
    { text: "Reminders go out", agreed: true },
  ]);
  card = writeLines(
    card,
    "uiux",
    shaping.map((shapes, at) => ({
      text: `Line ${String(at + 1)}`,
      why: "the usual way",
      shapes,
    })),
  );
  return writeLines(card, "tech", [{ text: "A daily check", why: "simple" }]);
}

test("a proposed line that shapes the outcome holds the hand-off until the team agrees it", () => {
  const card = planWith(true, false);
  assert.equal(planGap(card), "shaping");
  assert.throws(
    () => prototypeToHandOff(none, [], "shaping"),
    /show the team what they will get/,
  );
  assert.deepEqual(card.uiux[0], {
    id: "l-2",
    text: "Line 1",
    agreed: false,
    why: "the usual way",
    shapes: true,
  });
  assert.equal(card.uiux[1]?.shapes, undefined);
  assert.match(cardText(card), /l-2 \(proposed; why: .*; SHAPES what/);
  assert.match(
    cardText(card),
    /Shaping what the person gets, still only proposed: l-2/,
  );
  // Agreed (by the team's press, or written agreed after they changed it).
  const agreed = writeLines(card, "uiux", [{ id: "l-2", agreed: true }]);
  assert.equal(agreed.uiux[0]?.shapes, undefined);
  assert.equal(planGap(agreed), null);
});

test("at most three lines that shape the outcome are proposed at once, and never in Testing", () => {
  assert.equal(planGap(planWith(true, true, true)), "shaping");
  assert.throws(
    () => planWith(true, true, true, true),
    /At most 3 lines that shape what the person gets/,
  );
  assert.throws(
    () =>
      writeLines(EMPTY_CARD, "testing", [{ text: "A check", shapes: true }]),
    /Testing never shapes/,
  );
  // Agreed ones do not count against the three.
  const first = planWith(true, true, true);
  const agreed = writeLines(
    first,
    "uiux",
    first.uiux.map((one) => ({ id: one.id, agreed: true })),
  );
  assert.equal(
    writeLines(agreed, "tech", [{ text: "Fourth", why: "x", shapes: true }])
      .tech.length,
    2,
  );
});

test("a small screen needs no prototype: What you'll get is shown and the hand-off goes on from the plan and the sketch", () => {
  const card = planWith(true);
  const shown = resultOf(["A message says why.", "A button retries."], card);
  assert.equal(shown.kind, "result");
  assert.equal(shown.picks.length, 1);
  const agreed = writeLines(card, "uiux", [{ id: "l-2", agreed: true }]);
  assert.equal(prototypeToHandOff(none, [], planGap(agreed)), undefined);
});

test("a plan with only internal proposals hands off with no question", async () => {
  const card = planWith(false, false);
  assert.equal(planGap(card), null);
  const factory = await explorationsFactory();
  try {
    factory.store.saveCard("X-3", card);
    const made: string[] = [];
    const cards = {
      create: (_title: string, body: string) => {
        made.push(body);
        return Promise.resolve({ number: 52, url: "https://example.com/52" });
      },
      move: () => Promise.resolve(),
    } as unknown as Cards;
    await handOff(
      factory.store,
      "X-3",
      () => cards,
      cardWriter(factory.store, "X-3", () => Promise.resolve(null)),
    );
    assert.match(made[0] ?? "", /- _Proposed:_ Line 1 \(the usual way\)/);
  } finally {
    await factory.close();
  }
});

function savedCard(store: KobbleStore) {
  return store.card("X-3") ?? EMPTY_CARD;
}

test("the hand-off waits for What you'll get; Looks right agrees the picks and the hand-off goes on", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "write_card",
          {
            area: "product",
            lines: [{ text: "Customers get a reminder", agreed: true }],
          },
        ],
        [
          "write_card",
          {
            area: "uiux",
            lines: [
              {
                text: "The reminder is an email",
                why: "everyone has one",
                shapes: true,
              },
              { text: "A switch in Settings", why: "it is expected" },
            ],
          },
        ],
        [
          "write_card",
          { area: "tech", lines: [{ text: "A daily check", why: "simple" }] },
        ],
        ["hand_off", {}],
        [
          "show_result",
          {
            result: [
              "Customers get an email the day before.",
              "Staff can turn it off in Settings.",
            ],
          },
        ],
      ],
      reply: "Here is what you will get.",
    },
    { calls: [["hand_off", {}]], reply: "Handing it off." },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "You decide, hand it off" });
    const shown = await factory.settled("X-3");
    const [, , , held, show] = factory.answers[0] ?? [];
    assert.match(held ?? "", /show the team what they will get/);
    assert.match(show ?? "", /shows under your answer/);
    const doodle = shown.talk.messages.at(-1)!;
    const ask = doodle.ask;
    assert.ok(ask?.kind === "result");
    assert.deepEqual(ask.result, [
      "Customers get an email the day before.",
      "Staff can turn it off in Settings.",
    ]);
    assert.deepEqual(ask.picks, [
      { id: "l-2", title: "The reminder is an email", why: "everyone has one" },
    ]);
    // Waiting: nothing handed off, the line still only proposed.
    assert.notEqual(
      factory.store.get("explorations", "X-3")?.status,
      "handed-off",
    );
    assert.equal(savedCard(factory.store).uiux[0]?.agreed, false);
    // Only Looks right (yes) answers it.
    const wrong = await factory.press("/answer", {
      id: "X-3",
      ask: ask.id,
      picked: ["no"],
      text: "No",
    });
    assert.equal(wrong.status, 409);
    const tap = await factory.press("/answer", {
      id: "X-3",
      ask: ask.id,
      picked: ["yes"],
      text: "Looks right",
    });
    assert.equal(tap.status, 200);
    const after = await factory.settled("X-3");
    const card = savedCard(factory.store);
    assert.equal(card.uiux[0]?.agreed, true);
    assert.equal(card.uiux[1]?.agreed, false);
    assert.equal(planGap(card), null);
    const folded = after.talk.messages.find((one) => one.ask?.id === ask.id);
    assert.deepEqual(folded?.ask?.answered, { picked: ["yes"] });
    // The hand-off now goes past the hold (this factory has no board).
    assert.match(factory.answers[1]?.[0] ?? "", /No board is connected yet/);
  } finally {
    await factory.close();
  }
});

test("What you'll get is only for lines that shape the outcome, two to four lines; the person's own words leave them proposed", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        ["show_result", { result: ["One line", "Two lines"] }],
        [
          "write_card",
          {
            area: "uiux",
            lines: [{ text: "Email", why: "usual", shapes: true }],
          },
        ],
        ["show_result", { result: ["Only one line"] }],
        ["show_result", { result: ["One line", "Two lines"] }],
      ],
      reply: "Shown.",
    },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "Go" });
    const shown = await factory.settled("X-3");
    const [nothing, , few] = factory.answers[0] ?? [];
    assert.match(nothing ?? "", /Nothing shapes what the person gets/);
    assert.match(few ?? "", /2 to 4 lines/);
    const ask = shown.talk.messages.at(-1)?.ask;
    assert.ok(ask?.kind === "result");
    // The person writes something else: folded, the line still proposed.
    await factory.press("/say", { id: "X-3", text: "Make it a text instead" });
    assert.equal(savedCard(factory.store).uiux[0]?.agreed, false);
    assert.equal(planGap(savedCard(factory.store)), "shaping");
  } finally {
    await factory.close();
  }
});
