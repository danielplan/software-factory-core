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
    // Doodle never offers splitting: one card unless the team asks.
    assert.match(handOffAnswer(kept, 60), /build it now as one card/);
    assert.match(handOffAnswer(kept, 60), /Never offer splitting/);
    assert.doesNotMatch(handOffAnswer(kept, 60), /recommended/);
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
    await factory.close();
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
    await factory.close();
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
    await factory.close();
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
    await factory.close();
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
    await factory.close();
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
    await factory.close();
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
    await factory.close();
  }
});

// The same work split into three parts, the third named apart.
const THREE_PARTS = [
  PARTS,
  "",
  "### Part 3: A receipt for the kept basket",
  "A receipt is sent.",
  "ESTIMATE: 20-30 minutes",
].join("\n");
const SPLIT_THREE = `${SPEC}\nESTIMATE: 90-150 minutes\n${THREE_PARTS}`;
const RENAMED = SPLIT_SPEC.replace(
  "Part 2: Paying from the kept basket",
  "Part 2: Paying later",
);

// Answers with each text in turn, the last one from then on.
function writing(...texts: string[]): () => Promise<string> {
  let at = 0;
  return () => Promise.resolve(texts[Math.min(at++, texts.length - 1)] ?? "");
}

const count = (text: string, part: RegExp) =>
  [...text.matchAll(new RegExp(part, "g"))].length;

test("a split tried again writes its cards anew: one text each, and the part's title as it is now", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const cards = failingOnce(localCards(() => factory.store));
    const write = writing(SPLIT_SPEC, RENAMED);
    const more = { limit: 60, split: true };
    await assert.rejects(
      handOff(factory.store, "X-1", () => cards, write, more),
      /did not answer/,
    );
    const split = await handOff(factory.store, "X-1", () => cards, write, more);
    assert.ok(!split.later);
    const [first, second] = split.parts ?? [];
    assert.ok(first && second);
    const one = await cards.show(first.number);
    const two = await cards.show(second.number);
    assert.equal(count(one.body, /Part 1 of 2/), 1);
    assert.equal(count(two.body, /Part 2 of 2/), 1);
    assert.doesNotMatch(one.body, /The agreed plan/);
    assert.match(two.title, /· 2: Paying later$/);
    assert.doesNotMatch(two.body, /Paying from the kept basket/);
  } finally {
    await factory.close();
  }
});

test("the Backlog issue an exploration started from keeps its title and words, the plan added once", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const cards = failingOnce(localCards(() => factory.store));
    const own = await cards.create("Keep my basket", "As the shop asked.");
    const now = factory.store.get("explorations", "X-1");
    assert.ok(now);
    factory.store.put("explorations", { ...now, issue: own.number });
    const write = () => Promise.resolve(SPLIT_SPEC);
    const more = { limit: 60, split: true };
    await assert.rejects(
      handOff(factory.store, "X-1", () => cards, write, more),
      /did not answer/,
    );
    await handOff(factory.store, "X-1", () => cards, write, more);
    const issue = await cards.show(own.number);
    assert.equal(issue.title, "Keep my basket");
    assert.match(issue.body, /^As the shop asked\./);
    assert.equal(count(issue.body, /## The agreed plan/), 1);
    assert.equal(count(issue.body, /Part 1 of 2/), 1);
  } finally {
    await factory.close();
  }
});

// A card as its record keeps it, also once off the board.
function recordOf(store: KobbleStore, number: number) {
  const record = store.get("cards", String(number));
  assert.ok(record);
  return record;
}

test("split into three, then tried again as two: the third card is closed as replaced, unmarked and forgotten", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const cards = failingOnce(localCards(() => factory.store));
    const write = writing(SPLIT_THREE, SPLIT_SPEC);
    const more = { limit: 60, split: true };
    await assert.rejects(
      handOff(factory.store, "X-1", () => cards, write, more),
      /did not answer/,
    );
    const made = factory.store.get("explorations", "X-1")?.partCards ?? [];
    assert.equal(made.length, 3);
    const split = await handOff(factory.store, "X-1", () => cards, write, more);
    const [first, second, third] = made;
    assert.ok(first && second && third);
    assert.ok(!split.later);
    assert.deepEqual(
      split.parts?.map((one) => one.number),
      [first, second],
    );
    assert.deepEqual(factory.store.get("explorations", "X-1")?.partCards, [
      first,
      second,
    ]);
    const left = recordOf(factory.store, third);
    assert.deepEqual(
      { closed: left.closed, onBoard: left.onBoard, labels: left.labels },
      { closed: true, onBoard: false, labels: [] },
    );
    assert.match(left.comments.at(-1)?.body ?? "", /Replaced by #\d+/);
    assert.ok(!(await cards.list()).some((one) => one.number === third));
  } finally {
    await factory.close();
  }
});

test("a split that failed, then handed off as one card: the first card is that card, the others closed", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const cards = failingOnce(localCards(() => factory.store));
    const write = () => Promise.resolve(SPLIT_SPEC);
    await assert.rejects(
      handOff(factory.store, "X-1", () => cards, write, {
        limit: 60,
        split: true,
      }),
      /did not answer/,
    );
    const [first, second] =
      factory.store.get("explorations", "X-1")?.partCards ?? [];
    assert.ok(first && second);
    const handed = await handOff(factory.store, "X-1", () => cards, write);
    assert.equal(handed.later ? null : handed.issue, first);
    const card = await cards.show(first);
    const title = factory.store.get("explorations", "X-1")?.title ?? "";
    assert.equal(card.title, title);
    assert.doesNotMatch(card.body, /Part 1 of/);
    assert.equal(card.stage, "todo");
    assert.deepEqual(card.labels, [exploredLabel(title)]);
    assert.equal(recordOf(factory.store, second).closed, true);
    assert.deepEqual(factory.store.get("explorations", "X-1")?.partCards, [
      first,
    ]);
  } finally {
    await factory.close();
  }
});

// The GitHub board's cards, with its labels.
function labelled(github: ReturnType<typeof pretendGitHub>): Cards {
  return {
    ...githubCards(github.cli, BOARD, { looks: 1, every: 0 }),
    addLabels: (number, labels) =>
      addIssueLabels(github.cli, BOARD.repository, number, labels),
    removeLabels: (number, labels) =>
      removeIssueLabels(github.cli, BOARD.repository, number, labels),
  };
}

test("on GitHub, split into three then tried again as two: titles written anew, the third closed and off the board", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const github = pretendGitHub();
    const failing = failingOnce(labelled(github));
    const write = writing(SPLIT_THREE, RENAMED);
    const more = { limit: 60, split: true };
    await assert.rejects(
      handOff(factory.store, "X-1", () => failing, write, more),
      /did not answer/,
    );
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
    assert.deepEqual(github.asked.issues, [9, 10, 11]);
    assert.match(github.issues.get(10)?.title ?? "", /· 2: Paying later$/);
    assert.equal(count(github.issues.get(9)?.body ?? "", /Part 1 of 2/), 1);
    assert.ok(github.closed.has(11));
    assert.ok(github.removed.has(11));
    assert.deepEqual(github.labels.get(11), []);
    assert.ok(
      github.said.includes("#11: Replaced by #9, which does this now."),
    );
  } finally {
    await factory.close();
  }
});

test("on GitHub, a card brought onto the board on a retry is moved by its item while the board does not list it yet", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const github = pretendGitHub({
      addFails: "GitHub is down",
      showsAfter: 50,
    });
    const cards = labelled(github);
    const handed = () => handOff(factory.store, "X-1", () => cards);
    await assert.rejects(handed(), /GitHub is down/);
    const done = await handed();
    assert.equal(done.later ? null : done.issue, 9);
    assert.equal(github.asked.issues.length, 1);
    assert.equal(github.issues.get(9)?.column, "Ready");
    assert.deepEqual(github.labels.get(9), [
      exploredLabel(factory.store.get("explorations", "X-1")?.title ?? ""),
    ]);
  } finally {
    await factory.close();
  }
});
