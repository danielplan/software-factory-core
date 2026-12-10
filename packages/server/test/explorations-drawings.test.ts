import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { guidesFolder } from "@software-factory/skills";

import { explorationsFactory } from "./explorations-factory.ts";

// Drawings: Doodle draws the open question on the board in a few seconds,
// in the form that settles it, instead of a prototype. The team answers on
// the drawing (Looks right, or a comment), said in the conversation at once; a redraw
// is answered again.

const timeline = {
  form: "timeline",
  points: [
    { at: "Day 0", text: "Invoice sent" },
    { at: "Day 7", text: "Friendly reminder", stressed: true },
  ],
};

test("a drawing goes on the board, the team answers it, and Doodle hears it at once", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "draw",
          {
            title: " When reminders go ",
            madeUp: false,
            drawing: timeline,
            from: "idea",
          },
        ],
      ],
      reply: "I drew when the reminders go. Is day 7 right?",
    },
    {
      calls: [
        [
          "redraw",
          {
            id: "drawing-1",
            drawing: {
              ...timeline,
              points: [...timeline.points, { at: "Day 14", text: "Second" }],
            },
          },
        ],
      ],
      reply: "Added a second one at day 14.",
    },
  ]);
  try {
    assert.equal((await factory.press("/start", { id: "X-3" })).status, 200);
    const started = await factory.settled("X-3");
    const drawing = started.board.things.find((t) => t.kind === "drawing");
    assert.ok(drawing?.kind === "drawing");
    assert.equal(drawing.title, "When reminders go");
    assert.equal(drawing.drawing.form, "timeline");

    const answered = await factory.press("/board", {
      id: "X-3",
      do: {
        act: "react",
        id: "drawing-1",
        reaction: "change",
        words: "a second one after 14 days",
      },
    });
    assert.equal(answered.status, 200);
    const after = await factory.settled("X-3");
    const asked = factory.seen.at(-1)?.prompt ?? "";
    assert.match(asked, /On “When reminders go”: a second one after 14 days/);
    assert.match(
      asked,
      /When reminders go \(timeline\): Day 0: Invoice sent \/ Day 7: Friendly reminder The team said: change\./,
    );
    const redrawn = after.board.things.find((t) => t.id === "drawing-1");
    assert.ok(redrawn?.kind === "drawing");
    assert.equal(redrawn.reaction, undefined);
    assert.ok(
      redrawn.drawing.form === "timeline" &&
        redrawn.drawing.points.length === 3,
    );
  } finally {
    factory.close();
  }
});

test("a drawing that does not fit its form is refused", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "draw",
          {
            title: "Who gets one",
            madeUp: false,
            drawing: { form: "rules", rows: [] },
          },
        ],
      ],
      reply: "Hm.",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    const started = await factory.settled("X-3");
    assert.ok(!started.board.things.some((t) => t.kind === "drawing"));
  } finally {
    factory.close();
  }
});

test("a UI sketch of a few screens is read back with what takes you on", async () => {
  const phone = (screen: string, button: string) => ({
    screen,
    parts: [
      { type: "header", text: screen },
      { type: "item", text: "Order #12", meta: "2 cakes", label: "New" },
      { type: "button", text: button, tone: "primary" },
      { type: "open", open: "Who presses Ready" },
    ],
  });
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "draw",
          {
            title: "Marking an order ready",
            madeUp: true,
            drawing: {
              form: "screens",
              screens: [
                { ...phone("Orders", "Ready"), then: "Tap Ready" },
                phone("Order #12", "Send text"),
              ],
            },
          },
        ],
      ],
      reply: "Two screens: is this how staff would do it?",
    },
    { calls: [], reply: "Good." },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    const started = await factory.settled("X-3");
    const drawing = started.board.things.find((t) => t.kind === "drawing");
    assert.ok(
      drawing?.kind === "drawing" && drawing.drawing.form === "screens",
    );
    await factory.press("/board", {
      id: "X-3",
      do: { act: "react", id: drawing.id, reaction: "yes" },
    });
    await factory.settled("X-3");
    const asked = factory.seen.at(-1)?.prompt ?? "";
    assert.match(asked, /“Marking an order ready” looks right\./);
    assert.match(asked, /open \[OPEN: Who presses Ready\]/);
    assert.match(
      asked,
      /\(screens, made up\): Orders: header Orders \| item New, Order #12, 2 cakes \| button Ready \| open \[OPEN: Who presses Ready\] → Tap Ready \/ Order #12/,
    );
  } finally {
    factory.close();
  }
});

test("Doodle draws first on the board and makes a prototype only when asked", () => {
  const coach = readFileSync(
    join(guidesFolder, "exploration-coach.md"),
    "utf8",
  );
  assert.match(coach, /## Draw first, on the board/);
  assert.match(coach, /\*\*Draw the open question, not the whole idea\*\*/);
  assert.match(coach, /\*\*The real app only when asked\.\*\*/);
  assert.match(coach, /\*\*Made up is marked\*\*/);
});
