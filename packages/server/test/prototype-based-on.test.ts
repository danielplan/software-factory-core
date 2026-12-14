import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board } from "@software-factory/core";

import { explorationOf } from "../src/extensions/explorations/actions.ts";
import { linkedFromAll } from "../src/extensions/explorations/board-things.ts";
import { Refused } from "../src/refused.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { inGit } from "./git-project.ts";
import {
  builds,
  made,
  prototypesOf,
  SERVER,
  type Factory,
} from "./prototype-helpers.ts";

// A prototype is joined to what it is built from at once: its card is on the
// board, with an arrow from each sketch, idea or choice, while it is built,
// and stays so when the build fails or is stopped.

const fresh = { agreed: false, place: null, by: "person" as const };
const sketch = (id: string) => ({ ...fresh, id, kind: "sketch" as const });
const WAY = { name: "A switch", difference: "In settings." };

// A board with two sketches and a choice, and no prototype.
const BOARD: Board = {
  things: [
    sketch("sketch-1"),
    sketch("sketch-2"),
    {
      ...fresh,
      id: "choice-1",
      kind: "choice",
      title: "Which?",
      options: [
        { key: "A", name: "One", difference: "x" },
        { key: "B", name: "Two", difference: "y" },
      ],
      chosen: null,
    },
  ],
  links: [],
};

// The exploration has that board.
function boardOf(factory: Factory): Board {
  factory.store.saveBoard("X-1", BOARD);
  return BOARD;
}

const arrowsTo = (factory: Factory, to: string) =>
  factory.store
    .board("X-1")
    .links.filter((one) => one.to === to)
    .map((one) => [one.from, one.label]);

test("arrows go from each thing a prototype is built from, once, and never from itself", () => {
  const board = BOARD;
  const prototype = { ...fresh, id: "prototype-a", kind: "idea" as const };
  const withIt: Board = { ...board, things: [...board.things, prototype] };
  const next = linkedFromAll(
    withIt,
    ["sketch-1", "sketch-2", "sketch-1", "prototype-a"],
    "prototype-a",
  );
  assert.deepEqual(
    next.links.map((one) => [one.from, one.to, one.label]),
    [
      ["sketch-1", "prototype-a", ""],
      ["sketch-2", "prototype-a", ""],
    ],
  );
  // An arrow it has keeps its label.
  const labelled: Board = {
    ...withIt,
    links: [{ id: "link-1", from: "sketch-1", to: "prototype-a", label: "A" }],
  };
  assert.deepEqual(
    linkedFromAll(labelled, ["sketch-1"], "prototype-a").links,
    labelled.links,
  );
  assert.throws(
    () => linkedFromAll(withIt, ["sketch-9"], "prototype-a"),
    Refused,
  );
  assert.equal(linkedFromAll(withIt, undefined, "prototype-a"), withIt);
});

test("a prototype of one way is on the board with an arrow from each sketch while it is built", async () => {
  const factory = await explorationsFactory([], SERVER);
  const { prototypes } = prototypesOf(factory);
  try {
    inGit(factory.project);
    boardOf(factory);
    const x1 = explorationOf(factory.store, "X-1");
    await prototypes.start(x1, {
      from: WAY,
      basedOn: ["sketch-1", "sketch-2"],
      options: [],
    });
    // Doodle's turn is not over: it is being built.
    assert.equal(made(factory, "A").making, true);
    assert.deepEqual(arrowsTo(factory, "prototype-a"), [
      ["sketch-1", ""],
      ["sketch-2", ""],
    ]);
    // A turn that fails keeps the card and its arrows, with what went wrong.
    await prototypes.finish(x1, { said: "", problem: "It broke." });
    assert.deepEqual(arrowsTo(factory, "prototype-a"), [
      ["sketch-1", ""],
      ["sketch-2", ""],
    ]);
    assert.ok(!made(factory, "A").making);
  } finally {
    prototypes.close();
    await factory.close();
  }
});

test("a prototype of a choice's ways keeps its arrow and label, and gets one from each sketch too", async () => {
  const factory = await explorationsFactory([], SERVER);
  const { prototypes } = prototypesOf(factory);
  try {
    inGit(factory.project);
    boardOf(factory);
    const x1 = explorationOf(factory.store, "X-1");
    await prototypes.start(x1, {
      from: "choice-1",
      basedOn: ["sketch-2", "choice-1"],
      options: [],
    });
    assert.deepEqual(arrowsTo(factory, "prototype-a"), [
      ["choice-1", "A · B"],
      ["sketch-2", ""],
    ]);
    await prototypes.finish(x1, { said: "Made.", problem: null });
  } finally {
    prototypes.close();
    await factory.close();
  }
});

test("a thing that is not on the board refuses the start, and no prototype is put there", async () => {
  const factory = await explorationsFactory([], SERVER);
  const { prototypes } = prototypesOf(factory);
  try {
    inGit(factory.project);
    const board = boardOf(factory);
    const x1 = explorationOf(factory.store, "X-1");
    await assert.rejects(
      prototypes.start(x1, { from: WAY, basedOn: ["sketch-9"], options: [] }),
      /no thing “sketch-9”/,
    );
    assert.deepEqual(factory.store.board("X-1"), board);
  } finally {
    prototypes.close();
    await factory.close();
  }
});

test("a variant is joined to what it covers", async () => {
  const factory = await explorationsFactory([], SERVER);
  const { prototypes } = prototypesOf(factory);
  try {
    inGit(factory.project);
    boardOf(factory);
    const x1 = explorationOf(factory.store, "X-1");
    await builds(
      prototypes,
      x1,
      { from: WAY, basedOn: ["sketch-1"] },
      { "screen.txt": "one" },
    );
    await prototypes.variant(x1, "A", {
      name: "A tab",
      difference: "In its own tab.",
      basedOn: ["sketch-2"],
    });
    assert.deepEqual(arrowsTo(factory, "prototype-a"), [
      ["sketch-1", ""],
      ["sketch-2", ""],
    ]);
    assert.equal(made(factory, "A").variants?.length, 2);
    await prototypes.finish(x1, { said: "Made.", problem: null });
  } finally {
    prototypes.close();
    await factory.close();
  }
});
