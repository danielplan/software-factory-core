import assert from "node:assert/strict";
import { test } from "node:test";

import { applyAct } from "../src/extensions/explorations/board-acts.ts";

// The board's acts: options by letter, arrows between two things.

test("the board's acts: options by letter, arrows between two things, what stays", () => {
  const fresh = { agreed: false, place: null, by: "kobold" as const };
  const board = {
    things: [
      {
        ...fresh,
        id: "choice-1",
        kind: "choice" as const,
        title: "Which?",
        options: [{ key: "A", name: "One", difference: "x" }],
        chosen: null,
      },
      {
        ...fresh,
        id: "prototype-a",
        kind: "prototype" as const,
        key: "A",
        name: "One",
        difference: "x",
        branch: "proto/X-1-a",
        tests: [],
      },
    ],
    links: [],
  };
  const changed = applyAct(
    board,
    {
      act: "change",
      id: "choice-1",
      options: [
        { key: "a", name: "Uno" },
        { name: "Two", difference: "y" },
      ],
    },
    "kobold",
  ).board;
  const choice = changed.things[0];
  assert.ok(choice?.kind === "choice");
  assert.deepEqual(
    choice.options.map((o) => [o.key, o.name, o.difference]),
    [
      ["A", "Uno", "x"],
      ["B", "Two", "y"],
    ],
  );
  assert.throws(
    () =>
      applyAct(
        board,
        { act: "change", id: "choice-1", removeOptions: ["A"] },
        "kobold",
      ),
    /prototype stays/,
  );
  assert.throws(
    () =>
      applyAct(
        board,
        { act: "link", from: "choice-1", to: "choice-1" },
        "kobold",
      ),
    /two different things/,
  );
  assert.throws(
    () =>
      applyAct(
        board,
        { act: "unlink", from: "choice-1", to: "prototype-a" },
        "kobold",
      ),
    /no arrow/,
  );
  assert.throws(
    () =>
      applyAct(
        board,
        { act: "choose", id: "prototype-a", option: "A" },
        "person",
      ),
    /not a choice/,
  );
  assert.throws(
    () =>
      applyAct(board, { act: "choose", id: "choice-1", option: "Q" }, "person"),
    /no option Q/,
  );
  assert.throws(
    () => applyAct(board, { act: "agree", id: "gone", agreed: true }, "person"),
    /no thing “gone”/,
  );
});
