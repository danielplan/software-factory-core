import assert from "node:assert/strict";
import { test } from "node:test";

import type { KobbleStore } from "@software-factory/core";

import type { CardView, WorkView } from "../src/api.ts";
import { HandOffs } from "../src/extensions/explorations/handing-off.ts";
import { factoryView } from "../src/extensions/factory/factory-view.ts";
import { plugsOf } from "./plugs.ts";

// What the team sees while work is under way: that a hand-off runs (no
// stages, no steps); a clash with main only as a problem in Review; and a
// maker that goes on in its prototype's conversation after a restart.

test("a hand-off is known while it runs, once at a time, and not after", async () => {
  let changes = 0;
  const handOffs = new HandOffs(() => {
    changes++;
  });
  const done = await handOffs.run("X-1", async () => {
    assert.equal(handOffs.has("X-1"), true);
    assert.equal(handOffs.has("X-2"), false);
    await assert.rejects(
      handOffs.run("X-1", () => Promise.resolve(0)),
      /being handed off already/,
    );
    return 7;
  });
  assert.equal(done, 7);
  assert.equal(handOffs.has("X-1"), false);
  assert.equal(changes, 2);
  await assert.rejects(
    handOffs.run("X-2", () => Promise.reject(new Error("no board"))),
    /no board/,
  );
  assert.equal(handOffs.has("X-2"), false);
});

test("a clash with main asks for Resolve in Review; back in To do or Building the builder is on it", () => {
  const store = {
    all: () => [],
    board: () => ({ things: [] }),
  } as unknown as KobbleStore;
  const card = (number: number, stage: CardView["stage"]): CardView => ({
    number,
    title: `Card ${String(number)}`,
    stage,
    column: "",
    url: "",
    pullRequest: "https://example.test/pr",
    pullRequestState: "open",
    conflict: true,
    closed: false,
    asks: false,
  });
  const work = {
    cards: [card(1, "review"), card(2, "todo"), card(3, "doing")],
    builder: { hold: null },
  } as unknown as WorkView;
  const cards = factoryView(work, plugsOf(store)).columns.flatMap((column) =>
    column.cards.map((one) => [one.number, one.conflict, one.resolving]),
  );
  assert.deepEqual(
    cards.toSorted((a, b) => Number(a[0]) - Number(b[0])),
    [
      [1, true, false],
      [2, false, true],
      [3, false, true],
    ],
  );
});
