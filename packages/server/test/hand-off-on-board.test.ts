import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, KobbleStore } from "@software-factory/core";

import {
  type Cards,
  exploredLabel,
  UNFINISHED_LABEL,
} from "../src/cards/cards.ts";
import { handOff } from "../src/extensions/explorations/actions.ts";
import { settleExplorations } from "../src/extensions/explorations/hand-off-seen.ts";
import { handOffAnswer } from "../src/extensions/explorations/hand-off-result.ts";
import { localCards } from "../src/extensions/local/cards.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// A hand-off that stopped part-way leaves its cards remembered on the
// exploration. When those cards reach To do some other way (a person moves
// them, the board), the hand-off is done: the exploration reads as handed
// off, and handing off again never rewrites a card that is being built.

type Thing = Board["things"][number];

const SPEC = `Build the basket that waits.\n\n${"A line of the spec. ".repeat(30)}`;
const PARTS = [
  "SPLIT",
  "### Part 1: The basket is kept",
  "The basket stays when people leave.",
  "ESTIMATE: 30-50 minutes",
  "",
  "### Part 2: Paying from the kept basket",
  "Pay goes on from the kept basket.",
  "ESTIMATE: 40-55 minutes",
].join("\n");
const SPLIT_SPEC = `${SPEC}\nESTIMATE: 90-150 minutes\n${PARTS}`;
const REWRITTEN = SPLIT_SPEC.replace(
  "The basket stays when people leave.",
  "REWRITTEN TEXT",
);

function agreeChoices(store: KobbleStore): void {
  const board = store.board("X-1");
  store.saveBoard("X-1", {
    ...board,
    things: board.things
      .filter((one) => one.kind !== "prototype")
      .map((one): Thing =>
        one.kind === "choice"
          ? { ...one, agreed: true, chosen: one.options[0]?.key ?? null }
          : one,
      ),
  });
}

// The cards, with linking failing the first time: a split hand-off that
// stopped part-way, its two cards made and remembered, still in Backlog.
function failingOnce(cards: Cards): Cards {
  let failed = false;
  return {
    ...cards,
    dependOn: (number, on) => {
      if (failed) return cards.dependOn(number, on);
      failed = true;
      return Promise.reject(new Error("GitHub did not answer"));
    },
  };
}

async function stopped(
  factory: Awaited<ReturnType<typeof explorationsFactory>>,
) {
  agreeChoices(factory.store);
  const cards = failingOnce(localCards(() => factory.store));
  const more = { limit: 60, split: true };
  await assert.rejects(
    handOff(
      factory.store,
      "X-1",
      () => cards,
      () => Promise.resolve(SPLIT_SPEC),
      more,
    ),
    /did not answer/,
  );
  const made = factory.store.get("explorations", "X-1")?.partCards ?? [];
  const [first, second] = made;
  assert.ok(first && second);
  return { cards, first, second, more };
}

// What the pages do when they are opened (routes.ts): the board looked at,
// the prototypes told when an exploration is settled.
function looking(
  factory: Awaited<ReturnType<typeof explorationsFactory>>,
  cards: Cards,
  handing: string[] = [],
) {
  const settled: string[] = [];
  const look = () =>
    settleExplorations(
      {
        store: () => factory.store,
        cards: () => cards,
        handingOff: (id) => handing.includes(id),
        settled: (id) => {
          settled.push(id);
          return Promise.resolve();
        },
      },
      ["X-1"],
    );
  return { settled, look };
}

const statusOf = (factory: { store: KobbleStore }) =>
  factory.store.get("explorations", "X-1")?.status;

test("cards of an unfinished hand-off all moved to To do by hand: the exploration reads as handed off", async () => {
  const factory = await explorationsFactory();
  try {
    const { cards, first, second } = await stopped(factory);
    const { settled, look } = looking(factory, cards);
    await look();
    assert.equal(statusOf(factory), "exploring");
    await cards.move(first, "todo");
    // One card still in Backlog: the hand-off is still unfinished.
    await look();
    assert.equal(statusOf(factory), "exploring");
    assert.deepEqual(settled, []);
    await cards.move(second, "todo");
    await look();
    assert.equal(statusOf(factory), "handed-off");
    assert.equal(factory.store.get("explorations", "X-1")?.work, first);
    assert.deepEqual(settled, ["X-1"]);
    const title = factory.store.get("explorations", "X-1")?.title ?? "";
    for (const number of [first, second])
      assert.deepEqual((await cards.show(number)).labels, [
        exploredLabel(title),
      ]);
    // Opened again: nothing more to do.
    await look();
    assert.deepEqual(settled, ["X-1"]);
  } finally {
    await factory.close();
  }
});

test("cards moved on to In progress or Done, or closed, count as handed off too", async () => {
  const factory = await explorationsFactory();
  try {
    const { cards, first, second } = await stopped(factory);
    await cards.move(first, "doing");
    await cards.close?.(second, "done");
    await looking(factory, cards).look();
    assert.equal(statusOf(factory), "handed-off");
  } finally {
    await factory.close();
  }
});

test("a hand-off under way is left to itself, and a board that cannot be read changes nothing", async () => {
  const factory = await explorationsFactory();
  try {
    const { cards, first, second } = await stopped(factory);
    await cards.move(first, "todo");
    await cards.move(second, "todo");
    await looking(factory, cards, ["X-1"]).look();
    assert.equal(statusOf(factory), "exploring");
    const broken = {
      ...cards,
      list: () => Promise.reject(new Error("GitHub did not answer")),
    };
    await looking(factory, broken).look();
    assert.equal(statusOf(factory), "exploring");
    // The served page, with no board connected, still opens as it was.
    const page = await factory.page("X-1");
    assert.equal(page.exploration.status, "exploring");
    assert.deepEqual(page.exploration.partCards, [first, second]);
  } finally {
    await factory.close();
  }
});

test("a hand-off that really stopped, its cards in Backlog, still reads as unfinished and carries on", async () => {
  const factory = await explorationsFactory();
  try {
    const { cards, first, second, more } = await stopped(factory);
    const page = await factory.page("X-1");
    assert.equal(page.exploration.status, "exploring");
    assert.deepEqual(page.exploration.partCards, [first, second]);
    assert.ok((await cards.show(first)).labels.includes(UNFINISHED_LABEL));
    const split = await handOff(
      factory.store,
      "X-1",
      () => cards,
      () => Promise.resolve(SPLIT_SPEC),
      more,
    );
    assert.equal(split.leftAlone, undefined);
    assert.equal((await cards.show(second)).stage, "todo");
  } finally {
    await factory.close();
  }
});

test("handing off again with every card past Backlog changes no card and says which are being built", async () => {
  const factory = await explorationsFactory();
  try {
    const { cards, first, second, more } = await stopped(factory);
    await cards.move(first, "doing");
    await cards.move(second, "todo");
    const before = await Promise.all([first, second].map((n) => cards.show(n)));
    const handed = await handOff(
      factory.store,
      "X-1",
      () => cards,
      () => Promise.resolve(REWRITTEN),
      more,
    );
    assert.equal(handed.issue, first);
    assert.deepEqual(handed.leftAlone, [
      { number: first, stage: "doing" },
      { number: second, stage: "todo" },
    ]);
    const after = await Promise.all([first, second].map((n) => cards.show(n)));
    assert.deepEqual(
      after.map((one) => [one.title, one.body, one.stage]),
      before.map((one) => [one.title, one.body, one.stage]),
    );
    assert.equal(
      factory.store.get("explorations", "X-1")?.status,
      "handed-off",
    );
    assert.match(
      handOffAnswer(handed, 60),
      new RegExp(`#${String(first)} is already being built \\(In progress\\)`),
    );
  } finally {
    await factory.close();
  }
});

test("handing off again leaves a card being built as it is and finishes the others", async () => {
  const factory = await explorationsFactory();
  try {
    const { cards, first, second, more } = await stopped(factory);
    await cards.move(first, "doing");
    const before = await cards.show(first);
    const handed = await handOff(
      factory.store,
      "X-1",
      () => cards,
      () => Promise.resolve(REWRITTEN),
      more,
    );
    assert.deepEqual(handed.leftAlone, [{ number: first, stage: "doing" }]);
    const kept = await cards.show(first);
    assert.deepEqual(
      [kept.title, kept.body, kept.stage],
      [before.title, before.body, "doing"],
    );
    const other = await cards.show(second);
    assert.match(other.body, /Pay goes on/);
    assert.equal(other.stage, "todo");
    assert.deepEqual(other.waitsFor, [first]);
    assert.ok(!kept.labels.includes(UNFINISHED_LABEL));
  } finally {
    await factory.close();
  }
});

test("a card being built is not closed as a leftover when the hand-off is tried again with fewer parts", async () => {
  const factory = await explorationsFactory();
  try {
    const { cards, first, second } = await stopped(factory);
    await cards.move(second, "review");
    const handed = await handOff(
      factory.store,
      "X-1",
      () => cards,
      () => Promise.resolve(SPLIT_SPEC),
      // Handed off as one card now: the second card would be a leftover.
      {},
    );
    assert.equal(handed.issue, first);
    assert.equal((await cards.show(second)).closed, false);
    assert.equal((await cards.show(second)).stage, "review");
    assert.deepEqual(handed.leftAlone, [{ number: second, stage: "review" }]);
  } finally {
    await factory.close();
  }
});
