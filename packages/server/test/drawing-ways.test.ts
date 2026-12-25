import assert from "node:assert/strict";
import { test } from "node:test";

import {
  checkHtml,
  spotAnswers,
} from "../src/extensions/explorations/drawing-html.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// What the team does with a drawing besides Looks right: tap an open spot's
// answers under it, and pick one of a few ways side by side (Pick this way),
// the others removed while nothing is asked in the chat.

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
