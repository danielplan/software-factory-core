import assert from "node:assert/strict";
import { test } from "node:test";

import type { Card, Cards } from "../src/cards/cards.ts";
import {
  pinnedRelease,
  placeUpgradeCard,
} from "../src/updates/upgrade-card.ts";

const TITLE = "Upgrade Kobble to 0.15.0";

function card(number: number, over: Partial<Card> = {}): Card {
  return {
    number,
    title: TITLE,
    stage: "backlog",
    column: "Backlog",
    url: `https://github.com/o/r/issues/${number}`,
    labels: [],
    closed: false,
    waitsFor: [],
    ...over,
  };
}

function board(cards: Card[]) {
  const done: string[] = [];
  const fake = {
    list: () => Promise.resolve(cards),
    create: (title: string, _body: string, stage?: string) => {
      done.push(`create ${title} in ${stage}`);
      return Promise.resolve(card(99));
    },
    move: (number: number, stage: string) => {
      done.push(`move ${number} to ${stage}`);
      return Promise.resolve();
    },
  } as unknown as Cards;
  return { fake, done };
}

test("with no upgrade card on the board, one is made in To do", async () => {
  const { fake, done } = board([card(5, { title: "Something else" })]);
  await placeUpgradeCard(fake, TITLE, "body", () => {});
  assert.deepEqual(done, [`create ${TITLE} in todo`]);
});

test("a card another computer made is taken instead of making a second one", async () => {
  const { fake, done } = board([card(242), card(241)]);
  const told: number[] = [];
  await placeUpgradeCard(fake, TITLE, "body", (issue) =>
    told.push(issue.number),
  );
  assert.deepEqual(done, ["move 241 to todo"]);
  assert.deepEqual(told, [241]);
});

test("a card already further along is left where it is", async () => {
  const { fake, done } = board([card(7, { stage: "doing" })]);
  await placeUpgradeCard(fake, TITLE, "body", () => {});
  assert.deepEqual(done, []);
});

test("a closed card does not count", async () => {
  const { fake, done } = board([card(3, { closed: true })]);
  await placeUpgradeCard(fake, TITLE, "body", () => {});
  assert.deepEqual(done, [`create ${TITLE} in todo`]);
});

test("the pinned release is read from the project's pin", () => {
  assert.equal(
    pinnedRelease("github:o/software-factory-core#release-0.14.2"),
    "0.14.2",
  );
  assert.equal(pinnedRelease("file:../software-factory-core"), null);
  assert.equal(pinnedRelease(null), null);
});
