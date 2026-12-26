import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board } from "@software-factory/core";

import { drawnLikeTheProduct } from "../src/extensions/explorations/talk-things.ts";
import { builtAct } from "../src/extensions/explorations/hand-off-tool.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// Doodle's tools enforce the rules, so its guide does not have to say them:
// each refuses with a short reason (card #466).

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
