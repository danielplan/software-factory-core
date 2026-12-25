import assert from "node:assert/strict";
import { test } from "node:test";

import type { KobbleStore } from "@software-factory/core";

import type { Cards } from "../src/cards/cards.ts";
import type { Sorter } from "../src/extensions/signals/sorter.ts";
import { signalsView } from "../src/extensions/signals/views.ts";
import { sieving, writes } from "./pretend-sieve.ts";
import { sorterOn } from "./sorter-fixture.ts";
import { acme } from "./sort-fixture.ts";

// While a thing is handed off or dismissed, the server keeps it on the page
// and says so, so the page shows it working (also after leaving and coming
// back), and a second press makes no second card.

const TWO_BUGS = JSON.stringify({
  things: [
    ["The basket forgets", "S-0002"],
    ["The hour is wrong", "S-0003"],
  ].map(([title, signal]) => ({
    title,
    why: "Clear what to do.",
    signals: [signal],
    type: "bug",
    topic: "Basket",
    card: null,
    exploration: null,
  })),
});

async function sorted() {
  const { store, factory } = acme();
  let changes = 0;
  const sorter = sorterOn(store, factory, sieving([writes(TWO_BUGS)]).claude, {
    cards: () => [],
    changed: () => {
      changes += 1;
    },
  });
  await sorter.sort();
  return { sorter, store, changes: () => changes };
}

// A board whose cards are made only when the test says so.
function slowBoard() {
  const waiting: { make: () => void; fail: () => void }[] = [];
  let next = 90;
  const cards = {
    create: () =>
      new Promise((resolve, reject) => {
        const number = next++;
        waiting.push({
          make: () => {
            resolve({ number, url: `https://example.com/${String(number)}` });
          },
          fail: () => {
            reject(new Error("GitHub is down"));
          },
        });
      }),
  } as unknown as Cards;
  return { cards: () => cards, waiting };
}

const tick = () => new Promise((resolve) => setImmediate(resolve));

const shown = (sorter: Sorter, store: KobbleStore) =>
  signalsView(
    store,
    { connected: false, address: null, last: null, next: null, problem: null },
    {
      personas: [],
      tests: [],
      column: () => null,
      sorting: sorter.view(),
      interviews: [],
    },
  );

test("a thing being handed off stays and says so; a second press makes no second card", async () => {
  const { sorter, changes } = await sorted();
  const board = slowBoard();
  const before = changes();
  const handing = sorter.handOff("G-1", board.cards);
  assert.ok(changes() > before);
  assert.deepEqual(sorter.view().working, [{ id: "G-1", did: "handoff" }]);
  await assert.rejects(sorter.handOff("G-1", board.cards), /already/);
  await assert.rejects(sorter.dismiss("G-1"), /already/);
  assert.throws(() => sorter.explore("G-1", null), /already/);
  await tick();
  assert.equal(board.waiting.length, 1);
  board.waiting[0]?.make();
  await handing;
  assert.deepEqual(sorter.view().working, []);
  assert.deepEqual(
    sorter.view().groups.map((one) => one.id),
    ["G-2"],
  );
});

test("a hand-off that fails leaves the thing, free to try again", async () => {
  const { sorter, changes } = await sorted();
  const board = slowBoard();
  const handing = sorter.handOff("G-1", board.cards);
  await tick();
  const before = changes();
  board.waiting[0]?.fail();
  await assert.rejects(handing, /GitHub is down/);
  assert.ok(changes() > before);
  assert.deepEqual(sorter.view().working, []);
  assert.equal(sorter.view().groups.length, 2);
  assert.deepEqual(sorter.view().done, []);
});

test("Hand off all: every one says so until the run ends, then they leave together", async () => {
  const { sorter, store } = await sorted();
  const board = slowBoard();
  const handing = sorter.handOffAll(["G-1", "G-2"], board.cards);
  await tick();
  assert.equal(sorter.view().working.length, 2);
  board.waiting[0]?.make();
  await tick();
  // The first has its card, and waits with the rest, with its signal.
  assert.equal(sorter.view().groups.length, 2);
  assert.deepEqual(sorter.view().done, []);
  assert.equal(shown(sorter, store).signals.length, 2);
  assert.equal(shown(sorter, store).counts.new, 1);
  board.waiting[1]?.make();
  const done = await handing;
  assert.deepEqual(
    done.map((one) => one.id),
    ["#90", "#91"],
  );
  assert.deepEqual(sorter.view().groups, []);
  assert.equal(sorter.view().done.length, 2);
  assert.equal(shown(sorter, store).signals.length, 0);
});

test("Hand off all that fails: the ones with a card leave, the rest stay", async () => {
  const { sorter } = await sorted();
  const board = slowBoard();
  const handing = sorter.handOffAll(["G-1", "G-2"], board.cards);
  await tick();
  board.waiting[0]?.make();
  await tick();
  board.waiting[1]?.fail();
  await assert.rejects(handing, /GitHub is down/);
  assert.deepEqual(sorter.view().working, []);
  assert.deepEqual(
    sorter.view().groups.map((one) => one.id),
    ["G-2"],
  );
  assert.equal(sorter.view().done.length, 1);
});

test("Dismiss waits the same way", async () => {
  const { sorter } = await sorted();
  const dismissing = sorter.dismiss("G-1");
  assert.deepEqual(sorter.view().working, [{ id: "G-1", did: "dismiss" }]);
  await dismissing;
  assert.deepEqual(sorter.view().working, []);
});

test("Hand off all: one that fails says why, the others still go", async () => {
  const { sorter } = await sorted();
  const board = slowBoard();
  const handing = sorter.handOffAll(["G-1", "G-2"], board.cards);
  await tick();
  board.waiting[0]?.fail();
  await tick();
  board.waiting[1]?.make();
  await assert.rejects(handing, /GitHub is down/);
  const [left, ...rest] = sorter.view().groups;
  assert.equal(left?.id, "G-1");
  assert.match(left.failed ?? "", /GitHub is down/);
  assert.equal(rest.length, 0);
  assert.equal(sorter.view().done.length, 1);
  // Pressed again, the old reason is gone.
  const again = sorter.handOffAll(["G-1", "G-2"], board.cards);
  await tick();
  assert.equal(sorter.view().groups[0]?.failed, undefined);
  board.waiting[2]?.make();
  assert.equal((await again).length, 1);
});

test("two presses of Hand off all make one card each", async () => {
  const { sorter } = await sorted();
  const board = slowBoard();
  const first = sorter.handOffAll(["G-1", "G-2"], board.cards);
  await assert.rejects(
    sorter.handOffAll(["G-1", "G-2"], board.cards),
    /already/,
  );
  await tick();
  board.waiting[0]?.make();
  await tick();
  board.waiting[1]?.make();
  await first;
  await assert.rejects(sorter.handOffAll(["G-1"], board.cards), /no thing/);
  assert.equal(board.waiting.length, 2);
});

test("a recurring bug's card gets the label when it is handed off", async () => {
  const { sorter, store } = await sorted();
  const sorting = store.sorting();
  store.saveSorting({
    ...sorting,
    groups: sorting.groups.map((one) => ({ ...one, recurs: [12] })),
  });
  const labels: string[] = [];
  const cards = {
    create: () =>
      Promise.resolve({ number: 90, url: "https://example.com/90" }),
    addLabels: (number: number, added: string[]) => {
      labels.push(`${String(number)} ${added.join()}`);
      return Promise.resolve();
    },
  } as unknown as Cards;
  await sorter.handOff("G-1", () => cards);
  assert.deepEqual(labels, ["90 recurring"]);
});
