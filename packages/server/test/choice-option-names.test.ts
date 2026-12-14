import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, Thing } from "@software-factory/core";

import { applyAct } from "../src/extensions/explorations/board-acts.ts";

// An option's name is its title on the card, a few words: the explanation
// goes in its difference, and a letter in front of it is dropped.

const empty = { things: [], links: [] } as unknown as Board;
type Choice = Extract<Thing, { kind: "choice" }>;

// Every way says what it means (the choice tool asks for it), unless a test
// gives its own words.
const means = (options: Record<string, string>[]) =>
  options.map((one) => ({ difference: "Means this", ...one }));

const TWO = [
  { name: "Always", difference: "Every day" },
  { name: "Never", difference: "Not at all" },
];

function choiceOf(options: Record<string, string>[]): Choice {
  const board = applyAct(
    empty,
    {
      act: "choice",
      title: "When is it there?",
      options: means(options),
    },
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
  ]);
  assert.deepEqual(
    choice.options.map((one) => one.name),
    ["Always on at work", "Only when asked", "Never"],
  );
  assert.equal(
    choiceOf([{ name: "Plan B for later" }, { name: "Now" }]).options[0]?.name,
    "Plan B for later",
  );
});

test("a long name is taken whole: no limit on its letters", () => {
  const long =
    "Always present at work, watching every screen and stepping in whenever someone seems stuck";
  assert.equal(
    choiceOf([{ name: long }, { name: "Never" }]).options[0]?.name,
    long,
  );
});

test("changing an option to a long name is taken whole, and its old name stays otherwise", () => {
  const board = applyAct(
    empty,
    {
      act: "choice",
      title: "When?",
      options: TWO,
    },
    "kobold",
  ).board;
  const id = board.things[0]?.id ?? "";
  const longer = applyAct(
    board,
    { act: "change", id, options: [{ key: "A", name: "x".repeat(200) }] },
    "kobold",
  ).board.things[0];
  assert.ok(longer?.kind === "choice");
  assert.equal(longer.options[0]?.name.length, 200);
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
  ]);
  assert.deepEqual(
    choice.options.map((one) => one.name),
    ["Always on", "Q: what is it?", "Never"],
  );
  assert.deepEqual(
    choiceOf([
      { name: "A-frame tent" },
      { name: "B.Sc. students" },
    ]).options.map((one) => one.name),
    ["A-frame tent", "B.Sc. students"],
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
    { act: "choice", title: "When?", options: TWO },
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

test("an option's difference is a line of any length, trimmed", () => {
  const long =
    "Bring onto the main page what is known elsewhere: fuel in litres, running hours, next service (all in Care today)";
  const taken = choiceOf([
    { name: "Add missing figures", difference: long },
    { name: "Leave it" },
  ]);
  assert.equal(taken.options[0]?.difference, long);
  const short = choiceOf([
    {
      name: "Add missing figures",
      difference: " Litres, hours and next service on Home ",
    },
    { name: "Leave it" },
  ]);
  assert.equal(
    short.options[0]?.difference,
    "Litres, hours and next service on Home",
  );
});

test("an option never says it is the recommended one in its words", () => {
  const options: Record<string, string>[] = [
    {
      name: "Fewer figures",
      difference: "My pick: only what the owner acts on",
    },
    { name: "Fewer figures (recommended)" },
    { name: "Fewer figures", difference: "I recommend this one" },
  ];
  for (const option of options)
    assert.throws(() => choiceOf([option]), /give it as `recommended`/u);
});
