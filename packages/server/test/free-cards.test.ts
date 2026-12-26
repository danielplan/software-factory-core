import assert from "node:assert/strict";
import { test } from "node:test";

import { type Board, shownVersion } from "@software-factory/core";

import { applyAct } from "../src/extensions/explorations/board-acts.ts";

const EMPTY: Board = { things: [], links: [] };

const cardIn = (board: Board, id: string) => {
  const thing = board.things.find((one) => one.id === id);
  assert.ok(thing?.kind === "card");
  return thing;
};

const made = (title: string, board = EMPTY, from?: string) =>
  applyAct(
    board,
    {
      act: "card",
      title,
      content: `<p>${title}</p>`,
      ...(from ? { from } : {}),
    },
    "kobold",
  ).board;

void test("a card is made, linked, and a change keeps the version before", () => {
  const two = made("Two", made("One"), "card-1");
  assert.equal(two.links[0]?.from, "card-1");
  const changed = applyAct(
    two,
    { act: "card", id: "card-1", content: "<p>new</p>" },
    "kobold",
  ).board;
  const card = cardIn(changed, "card-1");
  assert.equal(card.versions.length, 2);
  assert.equal(card.title, "One");
  const back = applyAct(
    changed,
    { act: "version", id: "card-1", shown: 0 },
    "person",
  ).board;
  assert.equal(shownVersion(cardIn(back, "card-1")).content, "<p>One</p>");
  assert.equal(cardIn(back, "card-1").versions.length, 2);
});

void test("a card is put away and brought back, never removed", () => {
  const two = made("Two", made("One"));
  const away = applyAct(
    two,
    { act: "away", ids: ["card-1"], instead: "card-2" },
    "kobold",
  ).board;
  assert.equal(cardIn(away, "card-1").away, true);
  assert.equal(cardIn(away, "card-1").awayFor, "card-2");
  const back = applyAct(away, { act: "back", ids: ["card-1"] }, "person").board;
  assert.equal(cardIn(back, "card-1").away, undefined);
  assert.throws(
    () => applyAct(two, { act: "remove", id: "card-1" }, "kobold"),
    /put it away/,
  );
});

void test("a card loads nothing from outside", () => {
  for (const content of [
    '<img src="https://example.com/a.png">',
    '<iframe src="x"></iframe>',
  ])
    assert.throws(() =>
      applyAct(EMPTY, { act: "card", title: "x", content }, "kobold"),
    );
});

void test("what a person added is never changed or removed by the kobold", () => {
  const board = applyAct(EMPTY, { act: "note", text: "mine" }, "person").board;
  assert.throws(() =>
    applyAct(board, { act: "change", id: "note-1", text: "no" }, "kobold"),
  );
  assert.throws(() =>
    applyAct(board, { act: "card", id: "note-1", content: "no" }, "kobold"),
  );
  assert.throws(() =>
    applyAct(board, { act: "away", ids: ["note-1"] }, "kobold"),
  );
});
