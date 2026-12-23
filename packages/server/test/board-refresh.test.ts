// A reading of the board asked for while one is under way.

import assert from "node:assert/strict";
import { test } from "node:test";

import { pretendClaude, setUp, type Kept } from "./builder-stage.ts";

test("a reading asked for during another one answers with the board as it is after the ask", async () => {
  const kept = new Map<number, Kept>([
    [1, { title: "Before", stage: "todo", body: "", comments: [] }],
  ]);
  const { work, board } = setUp(
    kept,
    pretendClaude(() => "STATUS: done").claude,
    () => Promise.reject(new Error("No copy here.")),
    [],
  );
  const list = board.cards.list.bind(board.cards);
  let release = () => {};
  const slow = new Promise<void>((done) => {
    release = done;
  });
  let readings = 0;
  board.cards.list = async () => {
    const listed = structuredClone(await list());
    if (++readings === 1) await slow;
    return listed;
  };

  const first = work.refresh();
  const card = kept.get(1);
  assert.ok(card);
  card.title = "After";
  const second = work.refresh();
  release();
  await second;

  assert.equal(work.view().cards[0]?.title, "After");
  await first;
});
