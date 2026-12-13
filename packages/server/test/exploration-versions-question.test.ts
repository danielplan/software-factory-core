import assert from "node:assert/strict";
import { test } from "node:test";

import { applyAct } from "../src/extensions/explorations/board-acts.ts";
import { choicePrototype } from "../src/extensions/explorations/versions.ts";

// A new question in an exploration with a prototype becomes its variants.

test("a new question in an exploration with a prototype becomes its variants, in the same copy, on the variant shown so far", () => {
  const two = (title: string) => ({
    act: "choice" as const,
    title,
    options: [
      { name: "One way", difference: "Simple" },
      { name: "Another way", difference: "Flexible" },
    ],
  });
  let board = applyAct(
    { things: [], links: [] },
    two("Where?"),
    "kobold",
  ).board;
  const first = choicePrototype(board, "X-9", "choice-1", []);
  board = first.board;
  const made = board.things.find((t) => t.kind === "prototype");
  assert.ok(made?.kind === "prototype");
  board = {
    ...board,
    things: board.things.map((t) =>
      t.id === made.id
        ? {
            ...t,
            variant: "B",
            changes: ["Move the button up"],
            states: ["empty", "many"],
            tests: ["the button is up"],
          }
        : t,
    ),
  };
  // One choice is open at a time: the team decides the first.
  board = applyAct(
    board,
    { act: "choose", id: "choice-1", option: "A" },
    "person",
  ).board;
  board = applyAct(board, two("What does it say?"), "kobold").board;
  const second = choicePrototype(board, "X-9", "choice-2", []);
  assert.equal(second.key, first.key);
  const prototypes = second.board.things.filter((t) => t.kind === "prototype");
  assert.equal(prototypes.length, 1);
  const now = prototypes[0];
  assert.ok(now?.kind === "prototype");
  assert.deepEqual(
    now.variants?.map((one) => one.key),
    ["A", "B"],
  );
  assert.equal(now.variant, "A");
  assert.equal(now.name, "What does it say?");
  // The old question's changes, data states and tests stay behind.
  assert.equal(now.changes, undefined);
  assert.equal(now.states, undefined);
  assert.deepEqual(now.tests, []);
  assert.match(second.change ?? "", /new question: “What does it say\?”/);
  assert.match(
    second.change ?? "",
    /variant B \(“Another way”\) shows as the prototype's base/,
  );
  assert.ok(
    second.board.links.some((l) => l.from === "choice-2" && l.to === made.id),
  );
});
