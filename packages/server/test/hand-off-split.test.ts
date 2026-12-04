import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, KobbleStore } from "@software-factory/core";

import {
  type Cards,
  exploredLabel,
  UNFINISHED_LABEL,
} from "../src/cards/cards.ts";
import {
  addIssueLabels,
  removeIssueLabels,
} from "../src/extensions/github/labels.ts";
import { localCards } from "../src/extensions/local/cards.ts";
import { githubCards } from "../src/extensions/github/cards.ts";
import { handOff } from "../src/extensions/explorations/actions.ts";
import { handOffAnswer } from "../src/extensions/explorations/later.ts";
import { partsOf } from "../src/extensions/explorations/parts.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { BOARD, pretendGitHub } from "./pretend-github.ts";

// Split it: over the team's limit, the spec writer splits the hand-off into
// smaller parts; handed off split, each part is a card in To do that waits
// for the one before.

type Thing = Board["things"][number];

const SPEC = `Build the basket that waits.\n\n${"A line of the spec. ".repeat(30)}`;
const PARTS = [
  "SPLIT",
  "### Part 1: The basket is kept",
  "The basket stays when people leave.",
  "ESTIMATE: 30-50 minutes; like #12",
  "",
  "### Part 2: Paying from the kept basket",
  "Pay goes on from the kept basket.",
  "ESTIMATE: 40-55 minutes",
].join("\n");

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

type Done = { made: string[]; titles: string[]; steps: string[] };

function recording(done: Done): () => Cards {
  let next = 70;
  const cards = {
    create: (title: string, body: string, stage: string) => {
      done.titles.push(title);
      done.made.push(body);
      done.steps.push(`create ${stage}`);
      next += 1;
      return Promise.resolve({
        number: next,
        url: `https://example.com/${String(next)}`,
      });
    },
    dependOn: (number: number, on: number) => {
      done.steps.push(`#${String(number)} waits for #${String(on)}`);
      return Promise.resolve();
    },
    move: (number: number, stage: string) => {
      done.steps.push(`#${String(number)} to ${stage}`);
      return Promise.resolve();
    },
  } as unknown as Cards;
  return () => cards;
}

test("the parts are read after SPLIT, each with its estimate; fewer than two is no split", () => {
  const read = partsOf(`${SPEC}\nESTIMATE: 90-150 minutes\n${PARTS}`);
  assert.match(read.text, /ESTIMATE: 90-150 minutes$/);
  assert.deepEqual(
    read.parts.map((one) => [one.title, one.spec, one.estimate]),
    [
      [
        "The basket is kept",
        "The basket stays when people leave.",
        { low: 30, high: 50, like: [12] },
      ],
      [
        "Paying from the kept basket",
        "Pay goes on from the kept basket.",
        { low: 40, high: 55, like: [] },
      ],
    ],
  );
  const one = partsOf(
    `${SPEC}\nSPLIT\n### Part 1: Only\nAll.\nESTIMATE: 9-10 minutes`,
  );
  assert.deepEqual(one.parts, []);
  assert.deepEqual(partsOf(SPEC), { text: SPEC, parts: [] });
});

test("kept for later with parts, Split it makes their cards, each waiting for the one before", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const done: Done = { made: [], titles: [], steps: [] };
    const write = () =>
      Promise.resolve(`${SPEC}\nESTIMATE: 90-150 minutes\n${PARTS}`);
    const kept = await handOff(factory.store, "X-1", recording(done), write, {
      limit: 60,
    });
    assert.deepEqual(kept, {
      later: true,
      estimate: { low: 90, high: 150, like: [] },
      parts: 2,
    });
    assert.match(handOffAnswer(kept, 60), /split into 2 smaller cards/);
    const later = factory.store.get("explorations", "X-1")?.later;
    assert.ok(later);
    assert.equal(later.parts?.length, 2);
    assert.doesNotMatch(later.spec, /SPLIT/);

    const split = await handOff(factory.store, "X-1", recording(done), write, {
      limit: 60,
      split: true,
    });
    assert.deepEqual(done.steps, [
      "create backlog",
      "create backlog",
      "#72 waits for #71",
      "#71 to todo",
      "#72 to todo",
    ]);
    assert.ok(!split.later);
    assert.deepEqual(
      split.parts?.map((one) => one.number),
      [71, 72],
    );
    assert.match(done.titles[1] ?? "", /· 2: Paying from the kept basket$/);
    assert.match(done.made[0] ?? "", /\*\*Part 1 of 2\.\*\*/);
    assert.match(done.made[0] ?? "", /about 30–50 minutes of building/);
    assert.match(done.made[0] ?? "", /The whole plan/);
    assert.match(handOffAnswer(split, 60), /#71, #72/);
    const closed = factory.store.get("explorations", "X-1");
    assert.deepEqual(
      { status: closed?.status, work: closed?.work, later: closed?.later },
      { status: "handed-off", work: 71, later: undefined },
    );
  } finally {
    factory.close();
  }
});

test("without parts, Split it is refused", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const done: Done = { made: [], titles: [], steps: [] };
    const write = () => Promise.resolve(`${SPEC}\nESTIMATE: 90-150 minutes`);
    await handOff(factory.store, "X-1", recording(done), write, { limit: 60 });
    await assert.rejects(
      handOff(factory.store, "X-1", recording(done), write, {
        limit: 60,
        split: true,
      }),
      /no parts to split it into/,
    );
  } finally {
    factory.close();
  }
});

test("Split it on the first hand-off makes the parts' cards at once, not kept for later first", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const done: Done = { made: [], titles: [], steps: [] };
    const write = () =>
      Promise.resolve(`${SPEC}\nESTIMATE: 90-150 minutes\n${PARTS}`);
    const split = await handOff(factory.store, "X-1", recording(done), write, {
      limit: 60,
      split: true,
    });
    assert.ok(!split.later);
    assert.deepEqual(
      split.parts?.map((one) => one.number),
      [71, 72],
    );
    assert.deepEqual(split.estimate, { low: 90, high: 150, like: [] });
    const closed = factory.store.get("explorations", "X-1");
    assert.equal(closed?.status, "handed-off");
  } finally {
    factory.close();
  }
});

// The cards, with linking failing the first time it is asked for.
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

const SPLIT_SPEC = `${SPEC}\nESTIMATE: 90-150 minutes\n${PARTS}`;

test("a split hand-off that fails after its cards are made carries on with them when tried again", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const cards = failingOnce(localCards(() => factory.store));
    const write = () => Promise.resolve(SPLIT_SPEC);
    const more = { limit: 60, split: true };
    await assert.rejects(
      handOff(factory.store, "X-1", () => cards, write, more),
      /did not answer/,
    );
    const made = factory.store.get("explorations", "X-1")?.partCards;
    assert.ok(made);
    assert.equal(made.length, 2);
    const before = (await cards.list()).length;
    const explored = exploredLabel(
      factory.store.get("explorations", "X-1")?.title ?? "",
    );
    // Left behind, the cards say whose they are and that it did not finish.
    for (const number of made)
      assert.deepEqual((await cards.show(number)).labels, [
        explored,
        UNFINISHED_LABEL,
      ]);

    const split = await handOff(factory.store, "X-1", () => cards, write, more);
    assert.ok(!split.later);
    assert.deepEqual(
      split.parts?.map((one) => one.number),
      made,
    );
    assert.equal((await cards.list()).length, before);
    const [first, second] = made;
    assert.ok(first && second);
    const waiting = await cards.show(second);
    assert.deepEqual(waiting.waitsFor, [first]);
    assert.equal(waiting.stage, "todo");
    assert.equal((await cards.show(first)).stage, "todo");
    assert.deepEqual(waiting.labels, [explored]);
    assert.deepEqual((await cards.show(first)).labels, [explored]);
    assert.equal(
      factory.store.get("explorations", "X-1")?.status,
      "handed-off",
    );
  } finally {
    factory.close();
  }
});

test("on GitHub, the parts' cards are linked and moved while the board does not list them yet", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const github = pretendGitHub({ showsAfter: 50 });
    const lagging = githubCards(github.cli, BOARD, { looks: 1, every: 0 });
    const split = await handOff(
      factory.store,
      "X-1",
      () => lagging,
      () => Promise.resolve(SPLIT_SPEC),
      { limit: 60, split: true },
    );
    assert.ok(!split.later);
    assert.deepEqual(
      split.parts?.map((one) => one.number),
      [9, 10],
    );
    assert.equal(github.issues.get(9)?.column, "Ready");
    assert.equal(github.issues.get(10)?.column, "Ready");
  } finally {
    factory.close();
  }
});

test("on GitHub, a split hand-off tried again after a failure makes no second set of cards, and links once", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const github = pretendGitHub();
    const cards: Cards = {
      ...githubCards(github.cli, BOARD),
      addLabels: (number, labels) =>
        addIssueLabels(github.cli, BOARD.repository, number, labels),
      removeLabels: (number, labels) =>
        removeIssueLabels(github.cli, BOARD.repository, number, labels),
    };
    const write = () => Promise.resolve(SPLIT_SPEC);
    const more = { limit: 60, split: true };
    const failing = failingOnce(cards);
    await assert.rejects(
      handOff(factory.store, "X-1", () => failing, write, more),
      /did not answer/,
    );
    assert.equal(github.issues.get(10)?.column, "Backlog");
    assert.ok(github.labels.get(10)?.includes(UNFINISHED_LABEL));
    assert.ok(github.made.has(UNFINISHED_LABEL));
    const split = await handOff(
      factory.store,
      "X-1",
      () => failing,
      write,
      more,
    );
    assert.ok(!split.later);
    assert.deepEqual(
      split.parts?.map((one) => one.number),
      [9, 10],
    );
    assert.deepEqual(github.asked.issues, [9, 10]);
    assert.equal(github.issues.get(10)?.column, "Ready");
    for (const number of [9, 10])
      assert.deepEqual(github.labels.get(number), [
        exploredLabel(factory.store.get("explorations", "X-1")?.title ?? ""),
      ]);
    // Linking again is safe: GitHub would refuse the same link twice.
    await cards.dependOn(10, 9);
    assert.deepEqual(
      (await cards.show(10)).dependsOn.map((one) => one.number),
      [9],
    );
  } finally {
    factory.close();
  }
});

test("a hand-off's cards name their exploration in a label GitHub takes", () => {
  assert.equal(exploredLabel("Pay later"), "explored: Pay later");
  assert.equal(exploredLabel("Pay, later"), "explored: Pay later");
  const long = exploredLabel("A".repeat(80));
  assert.equal(long.length, 50);
  assert.match(long, /^explored: A+…$/);
});

test("a one-card hand-off is marked as its exploration's, and finished", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const cards = localCards(() => factory.store);
    const handed = await handOff(factory.store, "X-1", () => cards);
    assert.ok(!handed.later);
    const card = await cards.show(handed.issue);
    assert.equal(card.stage, "todo");
    assert.deepEqual(card.labels, [
      exploredLabel(factory.store.get("explorations", "X-1")?.title ?? ""),
    ]);
  } finally {
    factory.close();
  }
});
