import assert from "node:assert/strict";
import { test } from "node:test";

import type { Thing } from "@software-factory/core";

import { explorationsFactory } from "./explorations-factory.ts";
import { table } from "./table-call.ts";

// One question, shown in up to two places (decision 0110): the chat's taps
// and the board's table or ways. A tap in either answers the same record,
// Doodle hears it once, and the team's own words settle it.

const ways = [
  { name: "Factory puts them in", means: "Copied into its working copy" },
  { name: "Share at hand-off", means: "Any computer gets them" },
];
const compared = {
  title: "How should an agent get the drawings?",
  ways,
  recommended: "A",
  points: [{ label: "Work", cells: { A: "Small", B: "Medium" } }],
};
const question = {
  kind: "answers",
  question: "How should an agent get the drawings?",
  shows: ["choice-1"],
};
const asked: [string, Record<string, unknown>][] = [
  table(compared),
  ["ask", question],
];

async function open(more = 0) {
  const factory = await explorationsFactory([
    { calls: asked, reply: "Three ways, compared on the board." },
    ...Array.from({ length: more }, () => ({ calls: [], reply: "Got it." })),
  ]);
  await factory.press("/say", { id: "X-3", text: "The drawings are lost" });
  const page = await factory.settled("X-3");
  const ask = page.talk.messages.at(-1)?.ask;
  assert.ok(ask?.kind === "answers");
  return { factory, ask, page };
}

type Choice = Extract<Thing, { kind: "choice" }>;
const tableOn = (things: Thing[]) => {
  const found = things.find((one) => one.kind === "choice");
  assert.ok(found?.kind === "choice");
  return found satisfies Choice;
};
const yours = (messages: { from: string; text: string }[]) =>
  messages.filter((one) => one.from === "you").map((one) => one.text);

test("the question takes its answers and recommendation from the table, and the board moves to it", async () => {
  const { factory, ask, page } = await open();
  try {
    assert.deepEqual(
      ask.chips.map((chip) => [chip.label, chip.line]),
      ways.map((one) => [one.name, one.means]),
    );
    assert.equal(ask.recommended, "Factory puts them in");
    assert.deepEqual(ask.shows, ["choice-1"]);
    assert.equal(page.talk.pointed?.thing, "choice-1");
  } finally {
    await factory.close();
  }
});

test("a tap in the chat marks the table, and Doodle hears it once", async () => {
  const { factory, ask } = await open(1);
  try {
    await factory.press("/answer", {
      id: "X-3",
      ask: ask.id,
      picked: ["Share at hand-off"],
      text: "Share at hand-off",
    });
    const done = await factory.settled("X-3");
    assert.equal(tableOn(done.board.things).chosen, "B");
    assert.deepEqual(yours(done.talk.messages).slice(1), ["Share at hand-off"]);
  } finally {
    await factory.close();
  }
});

test("a tap on a column answers the chat's question, once even when tapped twice; another column changes it", async () => {
  const { factory, ask } = await open(2);
  try {
    const choose = (option: string) =>
      factory.press("/board", {
        id: "X-3",
        do: { act: "choose", id: "choice-1", option },
      });
    await choose("A");
    await choose("A");
    let done = await factory.settled("X-3");
    const answered = () =>
      done.talk.messages.find((one) => one.ask?.id === ask.id)?.ask?.answered;
    assert.deepEqual(answered(), { picked: ["Factory puts them in"] });
    assert.deepEqual(yours(done.talk.messages).slice(1), [
      "Factory puts them in",
    ]);
    await choose("B");
    done = await factory.settled("X-3");
    assert.deepEqual(answered(), { picked: ["Share at hand-off"] });
    assert.equal(tableOn(done.board.things).chosen, "B");
  } finally {
    await factory.close();
  }
});

test("Change in the chat picks again, only for the last question and only when said so", async () => {
  const { factory, ask } = await open(2);
  try {
    const tap = (label: string, change?: boolean) =>
      factory.press("/answer", {
        id: "X-3",
        ask: ask.id,
        picked: [label],
        text: label,
        change,
      });
    await tap("Factory puts them in");
    await factory.settled("X-3");
    assert.equal((await tap("Share at hand-off")).status, 409);
    assert.equal((await tap("Share at hand-off", true)).status, 200);
    const done = await factory.settled("X-3");
    assert.equal(tableOn(done.board.things).chosen, "B");
  } finally {
    await factory.close();
  }
});

test("own words settle the question: the table waits for nothing more", async () => {
  const { factory, ask } = await open(1);
  try {
    await factory.press("/say", { id: "X-3", text: "Neither, drop it" });
    const done = await factory.settled("X-3");
    const kept = done.talk.messages.find((one) => one.ask?.id === ask.id);
    assert.deepEqual(kept?.ask?.answered, { own: true });
    const shown = tableOn(done.board.things);
    assert.equal(shown.chosen, null);
    assert.equal(shown.ownWords, true);
  } finally {
    await factory.close();
  }
});

test("Hand off pressed leaves the question the board shows open, and nothing more is asked meanwhile", async () => {
  const { factory, ask } = await open();
  try {
    await factory.press("/hand-off-check", { id: "X-3", text: "" });
    const done = await factory.settled("X-3");
    const kept = done.talk.messages.find((one) => one.ask?.id === ask.id);
    assert.equal(kept?.ask?.answered, undefined);
  } finally {
    await factory.close();
  }
});

test("one question at a time: ready, another question and hand-off are refused while it waits", async () => {
  const factory = await explorationsFactory([
    { calls: asked, reply: "Two ways." },
    {
      calls: [
        [
          "ask",
          {
            kind: "answers",
            question: "And who is it for?",
            chips: [{ label: "Staff" }, { label: "Owners" }],
          },
        ],
        ["hand_off", {}],
      ],
      reply: "Waiting.",
    },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "The drawings are lost" });
    await factory.settled("X-3");
    await factory.press("/hand-off-check", { id: "X-3", text: "" });
    await factory.settled("X-3");
    const [second, handOff] = factory.answers[1] ?? [];
    assert.match(second ?? "", /How should an agent.*still waiting/);
    assert.match(handOff ?? "", /still (waiting|open)/);
  } finally {
    await factory.close();
  }
});
