import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board } from "@software-factory/core";

import { viewOf } from "../src/extensions/explorations/talk-view.ts";

// What the kobold says names things by their words, even when it says an id.

test("an id the kobold says reads as the thing's words", () => {
  const board = {
    things: [
      { id: "choice-1", kind: "choice", title: "What goes in first?" },
      { id: "choice-10", kind: "choice", title: "Another" },
    ],
    links: [],
  } as unknown as Board;
  const view = viewOf(
    undefined,
    [
      { from: "you", text: "What about choice-1?" },
      { from: "kobold", text: "In choice-1 you picked A; choice-10 waits." },
    ],
    null,
    board,
  );
  assert.deepEqual(
    view.messages.map((m) => m.text),
    [
      "What about choice-1?",
      "In “What goes in first?” you picked A; “Another” waits.",
    ],
  );
});
