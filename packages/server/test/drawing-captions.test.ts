import assert from "node:assert/strict";
import { test } from "node:test";

import { checkCaption } from "../src/extensions/explorations/drawing-caption.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// A way side by side comes with a short caption under it: two or three short
// lines, what happens and the trade-off. The limit is kept where Doodle
// writes it (the draw tool refuses), never by cutting a line with "…".

const way = (letter: string, caption?: string[]) =>
  [
    "draw",
    {
      kind: "html",
      title: `Way ${letter}`,
      html: `<b>${letter}</b>`,
      way: letter,
      ...(caption ? { caption } : {}),
    },
  ] as [string, Record<string, unknown>];

test("a caption is two or three short lines, trimmed, never cut", () => {
  assert.deepEqual(checkCaption([" Starts on its own. ", "Nothing to tap."]), [
    "Starts on its own.",
    "Nothing to tap.",
  ]);
  assert.equal(checkCaption(["One", "Two", "Three"]).length, 3);
  assert.throws(
    () => checkCaption(["Only one line"]),
    /two or three short lines/,
  );
  assert.throws(
    () => checkCaption(["a", "b", "c", "d"]),
    /two or three short lines/,
  );
  assert.throws(() => checkCaption(["a", " "]), /two or three short lines/);
  assert.throws(
    () => checkCaption(["Fine", "x ".repeat(50)]),
    /at most 80 letters/,
  );
});

test("a way needs its caption; it shows on the board and in what Doodle reads", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        way("A"),
        way("A", ["One line"]),
        way("A", [
          "Starts on its own.",
          "Nothing to tap, but it can surprise.",
        ]),
        way("B", ["Offered, one tap.", "Calm, but one more step."]),
      ],
      reply: "Two ways.",
    },
    { calls: [], reply: "Fine." },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    const started = await factory.settled("X-3");
    const [none, one] = factory.answers[0] ?? [];
    assert.match(none ?? "", /A way needs its caption/);
    assert.match(one ?? "", /two or three short lines/);
    const captions = started.board.things.flatMap((thing) =>
      thing.kind === "drawing" ? [thing.caption] : [],
    );
    assert.deepEqual(captions, [
      ["Starts on its own.", "Nothing to tap, but it can surprise."],
      ["Offered, one tap.", "Calm, but one more step."],
    ]);
    await factory.press("/board", {
      id: "X-3",
      do: { act: "pick-way", id: "drawing-2" },
    });
    await factory.settled("X-3");
    const asked = factory.seen.at(-1)?.prompt ?? "";
    assert.match(
      asked,
      /\(way B, picked: work on this one\)[^\n]* — Offered, one tap\. Calm, but one more step\./,
    );
    assert.doesNotMatch(asked, /Starts on its own/);
  } finally {
    await factory.close();
  }
});

test("a way drawn again keeps its caption, or takes a new one that is checked too", async () => {
  const again = (extra: Record<string, unknown>) =>
    [
      "draw",
      { kind: "html", id: "drawing-1", html: "<b>Again</b>", ...extra },
    ] as [string, Record<string, unknown>];
  const factory = await explorationsFactory([
    { calls: [way("A", ["First line.", "Second line."])], reply: "A way." },
    { calls: [again({})], reply: "Kept." },
    { calls: [again({ caption: ["Only one"] })], reply: "Refused." },
    { calls: [again({ caption: ["New one.", "New two."] })], reply: "New." },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    await factory.settled("X-3");
    const captionOf = async () => {
      const { board } = await factory.page("X-3");
      const found = board.things.find((thing) => thing.kind === "drawing");
      return found?.kind === "drawing" ? found.caption : undefined;
    };
    for (const [text, caption] of [
      ["Again", ["First line.", "Second line."]],
      ["Again", ["First line.", "Second line."]],
      ["Again", ["New one.", "New two."]],
    ] as const) {
      await factory.press("/say", { id: "X-3", text });
      await factory.settled("X-3");
      assert.deepEqual(await captionOf(), caption);
    }
    assert.match(factory.answers[2]?.[0] ?? "", /two or three short lines/);
  } finally {
    await factory.close();
  }
});
