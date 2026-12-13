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
      options: TWO,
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

test("an option's difference is one short line: a long one is refused, saying to shorten it", () => {
  const long =
    "Bring onto the main page what is known elsewhere: fuel in litres, running hours, next service (all in Care today)";
  assert.throws(
    () =>
      choiceOf([
        { name: "Add missing figures", difference: long },
        { name: "Leave it" },
      ]),
    /one short line \(at most 90 letters\).*shorten it.*points/u,
  );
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

test("changing an option to a long difference is refused; a kept long one stays", () => {
  const long = "x".repeat(91);
  const board = {
    things: [
      {
        id: "choice-1",
        kind: "choice",
        by: "kobold",
        title: "When?",
        options: [
          { key: "A", name: "Always", difference: long },
          { key: "B", name: "Never", difference: "Not at all" },
        ],
      },
    ],
    links: [],
  } as unknown as Board;
  assert.throws(
    () =>
      applyAct(
        board,
        {
          act: "change",
          id: "choice-1",
          options: [{ key: "A", difference: long }],
        },
        "kobold",
      ),
    /at most 90 letters/u,
  );
  const renamed = applyAct(
    board,
    { act: "change", id: "choice-1", options: [{ key: "A", name: "Often" }] },
    "kobold",
  ).board.things[0];
  assert.ok(renamed?.kind === "choice");
  assert.deepEqual(renamed.options[0], {
    key: "A",
    name: "Often",
    difference: long,
  });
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
