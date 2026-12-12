import assert from "node:assert/strict";
import { test } from "node:test";

import { BoardWork } from "../src/extensions/factory/builder/board-work.ts";
import { readStatus } from "../src/extensions/factory/builder/build-status.ts";
import { withBuilder } from "../src/extensions/factory/builder/claim.ts";
import type { Jobs } from "../src/extensions/factory/builder/jobs.ts";
import { markComment } from "../src/extensions/factory/builder/protocol.ts";
import { StatusKeeper } from "../src/extensions/factory/builder/status-keeper.ts";
import { factoryView } from "../src/extensions/factory/factory-view.ts";
import { type Kept, pretendBoard } from "./builder-stage.ts";

// Two builders on one board: what the one that took a card keeps on it is
// what the other one's factory shows, after its next reading of the board.

const START = new Date("2026-12-12T14:00:00Z").getTime();
let clock = START;
const now = () => new Date(clock);
const later = (minutes: number) => {
  clock += minutes * 60_000;
};

function board() {
  const kept = new Map<number, Kept>([
    [
      7,
      {
        title: "Invoices",
        stage: "doing",
        body: "As written.",
        comments: [
          {
            author: "michele",
            body: markComment(
              withBuilder("The builder started on this card.", "A"),
              "started",
            ),
            at: new Date(START).toISOString(),
            where: "card",
          },
        ],
      },
    ],
  ]);
  return { kept, ...pretendBoard(kept) };
}

function builderA(cards: ReturnType<typeof board>["cards"]) {
  return new StatusKeeper({
    cards,
    builder: "A",
    computer: () => "Michele's Mac",
    now,
  });
}

// The other computer's factory, its builder off: it only watches.
function watcherB(cards: ReturnType<typeof board>["cards"]) {
  return new BoardWork({
    cards,
    pullRequests: { find: () => Promise.resolve(null) } as never,
    jobs: { wasReverted: () => false } as unknown as Jobs,
    onChange: () => undefined,
    builder: "B",
    now,
  });
}

const signOn = (work: BoardWork) =>
  work.view().cards.find((card) => card.number === 7)?.sign;

test("computer B shows the step computer A keeps, after its next reading", async () => {
  const { kept, cards } = board();
  const a = builderA(cards);
  a.begin(7);
  a.step(7, "Implement");
  a.session(7, 2, 3);
  await a.settled();

  const work = watcherB(cards);
  assert.equal(signOn(work), undefined);
  await work.refresh();
  const sign = signOn(work);
  assert.equal(sign?.state, "building");
  assert.equal(sign.here, false);
  assert.equal(sign.step, "Implement");
  assert.deepEqual(sign.session, { n: 2, of: 3 });
  assert.equal(sign.computer, "Michele's Mac");
  assert.equal(sign.account, "michele");

  // The conversation is untouched: the status is not a word on the card.
  const view = factoryView(work.view(), { ideas: null, signals: null });
  const building = view.columns.find((c) => c.id === "building");
  assert.equal(building?.cards[0]?.sign?.step, "Implement");
  assert.equal(kept.get(7)?.comments.length, 2);
});

test("the status is one comment, edited at each step and each sign of life", async () => {
  const { kept, cards } = board();
  const a = builderA(cards);
  a.begin(7);
  for (const step of ["Take", "Implement", "Checks"]) {
    a.step(7, step);
    later(3);
  }
  a.beat(7);
  later(10);
  a.beat(7);
  await a.settled();
  const statuses = (kept.get(7)?.comments ?? []).flatMap(
    (c) => readStatus(c.body) ?? [],
  );
  assert.equal(statuses.length, 1);
  assert.equal(statuses[0]?.step, "Checks");
  assert.equal(statuses[0].last, now().toISOString());
  // One write per step change, one per sign of life.
  assert.equal(
    kept.get(7)?.comments.length,
    2,
    "the card has its start and one status comment",
  );
});

test("built elsewhere and quiet for 30 minutes: no sign; a sign of life brings it back", async () => {
  const { cards } = board();
  const a = builderA(cards);
  a.begin(7);
  a.step(7, "Checks");
  await a.settled();
  const work = watcherB(cards);
  later(29);
  await work.refresh();
  assert.equal(signOn(work)?.state, "building");
  later(2);
  assert.equal(signOn(work)?.state, "no-sign");
  a.beat(7);
  await a.settled();
  await work.refresh();
  assert.equal(signOn(work)?.state, "building");
  a.end(7);
});

test("a write that fails does not stop the builder, and the next one goes through", async () => {
  const { cards } = board();
  const problems: string[] = [];
  let failing = true;
  const keeper = new StatusKeeper({
    cards: {
      keepComment: (...args) =>
        failing
          ? Promise.reject(new Error("GitHub is busy"))
          : (cards.keepComment?.(...args) ?? Promise.resolve()),
    },
    builder: "A",
    computer: () => "Mac",
    now,
    onProblem: (line) => problems.push(line),
  });
  keeper.begin(7);
  keeper.step(7, "Implement");
  await keeper.settled();
  assert.match(problems[0] ?? "", /GitHub is busy/);
  failing = false;
  keeper.step(7, "Checks");
  await keeper.settled();
  const work = watcherB(cards);
  await work.refresh();
  assert.equal(signOn(work)?.step, "Checks");
  keeper.end(7);
});

test("a factory without a name writes nothing", async () => {
  const { kept, cards } = board();
  const keeper = new StatusKeeper({
    cards,
    builder: undefined,
    computer: () => "Mac",
    now,
  });
  keeper.begin(7);
  keeper.step(7, "Implement");
  await keeper.settled();
  assert.equal(kept.get(7)?.comments.length, 1);
  assert.equal(keeper.localOf(7)?.step, "Implement");
  keeper.end(7);
  assert.equal(keeper.localOf(7), null);
});

test("the sign shows on cards in Building and on no card in another column", async () => {
  const { cards } = board();
  const a = builderA(cards);
  a.begin(7);
  a.step(7, "Checks");
  await a.settled();
  const work = watcherB(cards);
  await work.refresh();
  const view = work.view();
  const sign = view.cards.find((card) => card.number === 7)?.sign;
  assert.ok(sign);
  const others = ["todo", "review", "done"] as const;
  const moved = {
    ...view,
    cards: [
      ...view.cards,
      ...others.map((stage, at) => ({
        ...view.cards[0],
        number: 20 + at,
        stage,
        sign,
      })),
    ],
  } as unknown as Parameters<typeof factoryView>[0];
  const columns = factoryView(moved, { ideas: null, signals: null }).columns;
  for (const column of columns)
    for (const one of column.cards)
      assert.equal(
        one.sign !== null,
        column.id === "building",
        `${column.id} #${String(one.number)}`,
      );
  assert.ok(columns.find((c) => c.id === "building")?.cards[0]?.sign);
  a.end(7);
});
