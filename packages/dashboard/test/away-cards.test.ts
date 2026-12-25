import assert from "node:assert/strict";
import { test } from "node:test";

import {
  awayUnder,
  foldedCards,
} from "../src/extensions/explorations/board/away.ts";

const card = (id: string, away?: boolean, awayFor?: string) => ({
  id,
  kind: "card",
  away,
  awayFor,
});

void test("cards put away are listed under the one taken", () => {
  const things = [card("card-1", true, "card-2"), card("card-2")];
  assert.deepEqual([...awayUnder(things)], [["card-2", ["card-1"]]]);
  assert.deepEqual([...foldedCards(things, [])], ["card-1"]);
  assert.equal(foldedCards(things, ["card-2"]).size, 0);
});

void test("with no card left to list them under, they are drawn", () => {
  assert.equal(foldedCards([card("card-1", true)], []).size, 0);
});
