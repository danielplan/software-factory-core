import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, Thing } from "@software-factory/core";

import { applyAct } from "../src/extensions/explorations/board-acts.ts";

// An option's name is its title on the card, a few words: the explanation
// goes in its difference, and a letter in front of it is dropped.

const empty = { things: [], links: [] } as unknown as Board;
type Choice = Extract<Thing, { kind: "choice" }>;

function choiceOf(options: Record<string, string>[]): Choice {
  const board = applyAct(
    empty,
    { act: "choice", title: "When is it there?", options },
    "kobold",
  ).board;
  const thing = board.things.find((one) => one.kind === "choice");
  assert.ok(thing?.kind === "choice");
  return thing;
}

test("a letter written in front of an option's name is dropped", () => {
  const choice = choiceOf([
    { name: "A · Always on at work" },
    { name: "B: Only when asked" },
    { name: "C) Never" },
    { name: "Plan B for later" },
  ]);
  assert.deepEqual(
    choice.options.map((one) => one.name),
    ["Always on at work", "Only when asked", "Never", "Plan B for later"],
  );
});

test("a long name is refused, saying where the explanation goes", () => {
  const long =
    "Always present at work, watching every screen and stepping in whenever someone seems stuck";
  assert.throws(
    () => choiceOf([{ name: long }, { name: "Never" }]),
    /a few words \(at most 60 letters\).*difference/u,
  );
});

test("changing an option to a long name is refused, and its old name stays otherwise", () => {
  const board = applyAct(
    empty,
    {
      act: "choice",
      title: "When?",
      options: [{ name: "Always", difference: "Every day" }],
    },
    "kobold",
  ).board;
  const id = board.things[0]?.id ?? "";
  assert.throws(() =>
    applyAct(
      board,
      { act: "change", id, options: [{ key: "A", name: "x".repeat(61) }] },
      "kobold",
    ),
  );
  const kept = applyAct(
    board,
    { act: "change", id, options: [{ key: "A", difference: "Every hour" }] },
    "kobold",
  ).board.things[0];
  assert.ok(kept?.kind === "choice");
  assert.deepEqual(kept.options[0], {
    key: "A",
    name: "Always",
    difference: "Every hour",
  });
});

test("only one of the choice's own letters is dropped, and a name that is only a letter is refused", () => {
  const choice = choiceOf([
    { name: "A · Always on" },
    { name: "Q: what is it?" },
    { name: "C — Never" },
    { name: "A-frame tent" },
    { name: "B.Sc. students" },
  ]);
  assert.deepEqual(
    choice.options.map((one) => one.name),
    ["Always on", "Q: what is it?", "Never", "A-frame tent", "B.Sc. students"],
  );
  for (const name of ["A · ", "B:", "B )", "A —"])
    assert.throws(
      () => choiceOf([{ name: "Always" }, { name }]),
      /only the option's letter: give it a name/u,
      name,
    );
});

test("changing an option keeps a letter that is not the choice's, and refuses only a letter", () => {
  const board = applyAct(
    empty,
    { act: "choice", title: "When?", options: [{ name: "Always" }] },
    "kobold",
  ).board;
  const id = board.things[0]?.id ?? "";
  const renamed = (name: string) => {
    const thing = applyAct(
      board,
      { act: "change", id, options: [{ key: "A", name }] },
      "kobold",
    ).board.things[0];
    assert.ok(thing?.kind === "choice");
    return thing.options[0]?.name;
  };
  assert.equal(renamed("A) Every day"), "Every day");
  assert.equal(renamed("Z: zero days"), "Z: zero days");
  assert.throws(() => renamed("A · "), /only the option's letter/u);
});
