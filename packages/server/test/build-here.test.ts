import assert from "node:assert/strict";
import { test } from "node:test";

import { withPlan } from "../src/cards/cards.ts";
import { CardControls } from "../src/extensions/factory/builder/card-controls.ts";
import {
  claimOf,
  withBuilder,
} from "../src/extensions/factory/builder/claim.ts";
import {
  markComment,
  readNote,
} from "../src/extensions/factory/builder/protocol.ts";
import {
  type Kept,
  now,
  pretendClaude,
  project,
  setUp,
} from "./builder-stage.ts";

const plan = withPlan("Say hello.", "Add HELLO.md.");
const lastOf = (card: Kept | undefined) => card?.comments.at(-1)?.body ?? "";

test("Build here: a card another factory holds gets a take-over note and goes to To do; its branch is said when it was pushed", async () => {
  const { copy } = await project();
  const started = (who: string) => ({
    author: "mate",
    body: markComment(
      withBuilder("The builder started on this card.", who),
      "started",
    ),
    at: now(),
    where: "card" as const,
  });
  const paused = {
    author: "mate",
    body: markComment("Paused.", "paused"),
    at: now(),
    where: "card" as const,
  };
  const kept = new Map<number, Kept>([
    [
      3,
      {
        title: "Theirs",
        stage: "doing",
        body: plan,
        comments: [started("f-2"), paused],
      },
    ],
    [
      4,
      { title: "Mine", stage: "doing", body: plan, comments: [started("f-1")] },
    ],
    [5, { title: "Todo", stage: "todo", body: plan, comments: [] }],
    [
      7,
      { title: "Fast", stage: "doing", body: plan, comments: [started("f-2")] },
    ],
    [
      6,
      {
        title: "Pushed",
        stage: "doing",
        body: plan,
        comments: [started("f-2")],
      },
    ],
  ]);
  const { claude } = pretendClaude(() => "Done.\nSTATUS: done");
  const made = setUp(kept, claude, copy, []);
  const taken: number[] = [];
  const controls = new CardControls(
    made.board.cards,
    made.jobs.holds,
    { refresh: () => Promise.resolve(), wait: { clear: () => undefined } },
    {
      me: "f-1",
      account: () => Promise.resolve("owner"),
      begun: (number) => Promise.resolve(number === 6),
      takeOver: (number) => {
        taken.push(number);
        return Promise.resolve(number !== 7);
      },
    },
  );
  await assert.rejects(controls.buildHere(4), /not held by another/);
  await assert.rejects(controls.buildHere(5), /not held by another/);

  await controls.buildHere(3);
  const three = kept.get(3);
  assert.equal(three?.stage, "todo");
  assert.equal(readNote(lastOf(three)), "moved-back");
  assert.match(lastOf(three), /Taken over by owner's factory/);
  assert.doesNotMatch(lastOf(three), /branch/);
  assert.equal(claimOf(three.comments), undefined);

  await controls.buildHere(6);
  const six = kept.get(6);
  assert.match(lastOf(six), /factory\/issue-6/);
  assert.match(lastOf(six), /carries on from/);

  // Another computer took it at that very moment: nothing is written.
  await assert.rejects(controls.buildHere(7), /just changed hands/);
  assert.equal(kept.get(7)?.stage, "doing");
  assert.deepEqual(taken, [3, 6, 7]);
});
