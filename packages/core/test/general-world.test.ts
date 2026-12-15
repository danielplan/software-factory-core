import assert from "node:assert/strict";
import { test } from "node:test";

import {
  GENERAL_KEYS,
  generalStates,
  startWorld,
  statesSchema,
  worldSchema,
} from "../src/index.ts";

// The factory's general states: what a product with no world of its own
// shows, made from a few rows the kobold writes in the product's own tables.

const NOW = new Date("2026-12-15T10:00:00.000Z");

const base = {
  signed_in: { shop: "c-1" },
  tables: {
    catalogue: [{ id: "k-1", name: "Tea", kind: "drink" }],
    orders: [
      {
        id: "o-1",
        customer_id: "c-1",
        title: "Two teas",
        status: "placed",
        placed_at: "2026-12-14T09:00:00.000Z",
        due: "2026-12-20",
      },
      {
        id: "o-2",
        customer_id: "c-1",
        title: "A coffee",
        status: "paid",
        placed_at: "2026-12-15T08:00:00.000Z",
        due: "2026-12-21",
      },
    ],
  },
  grows: ["orders"],
};

function rowsOf(key: string, table: string) {
  const state = generalStates(base, NOW)[key];
  assert.ok(state, `no state ${key}`);
  return state.tables[table] ?? [];
}

test("the general states come in a fixed order, the base first", () => {
  assert.deepEqual(Object.keys(generalStates(base, NOW)), [
    "everyday",
    "empty",
    "first-visit",
    "busy",
    "long-values",
    "service-failing",
    "slow-load",
    "old-record",
  ]);
  assert.deepEqual(rowsOf("everyday", "orders"), base.tables.orders);
});

test("only the states offered are made, the everyday one always", () => {
  assert.deepEqual(Object.keys(generalStates(base, NOW, [])), ["everyday"]);
  assert.deepEqual(
    Object.keys(generalStates(base, NOW, ["busy", "empty", "nothing"])),
    ["everyday", "empty", "busy"],
  );
  assert.deepEqual(GENERAL_KEYS, [
    "empty",
    "first-visit",
    "busy",
    "long-values",
    "service-failing",
    "slow-load",
    "old-record",
  ]);
});

test("every state fits what a prototype and the store read", () => {
  const states = generalStates(base, NOW);
  assert.doesNotThrow(() => statesSchema.parse(states));
  for (const [key, state] of Object.entries(states))
    assert.doesNotThrow(
      () => worldSchema.parse(startWorld(key, state, NOW)),
      key,
    );
});

test("empty has no rows at all; a first visit only what is there from the start", () => {
  assert.deepEqual(rowsOf("empty", "orders"), []);
  assert.deepEqual(rowsOf("empty", "catalogue"), []);
  assert.deepEqual(rowsOf("first-visit", "orders"), []);
  assert.deepEqual(rowsOf("first-visit", "catalogue"), base.tables.catalogue);
});

test("a world with no rows has only the states that differ", () => {
  const blank = generalStates({ signed_in: {}, tables: {} }, NOW);
  assert.deepEqual(Object.keys(blank), [
    "everyday",
    "service-failing",
    "slow-load",
  ]);
});

test("a first visit that would be the same as empty is left out", () => {
  const all = generalStates({ ...base, grows: undefined }, NOW);
  assert.equal("first-visit" in all, false);
});

test("busy fills each growing table to 200 rows, every id its own", () => {
  const orders = rowsOf("busy", "orders");
  assert.equal(orders.length, 200);
  assert.equal(new Set(orders.map((row) => row.id)).size, 200);
  assert.equal(rowsOf("busy", "catalogue").length, 1);
});

test("very long values stretch the texts, not the ids, times or kinds", () => {
  const [first] = rowsOf("long-values", "orders");
  assert.ok(first);
  assert.ok(String(first.title).length > 200);
  assert.ok(String(first.title).startsWith("Two teas"));
  assert.equal(first.id, "o-1");
  assert.equal(first.customer_id, "c-1");
  assert.equal(first.status, "placed");
  assert.equal(first.placed_at, "2026-12-14T09:00:00.000Z");
  assert.equal(first.due, "2026-12-20");
});

test("a failing service and a slow load carry a flag next to the data", () => {
  const { "service-failing": failing, "slow-load": slow } = generalStates(
    base,
    NOW,
  );
  assert.ok(failing);
  assert.ok(slow);
  assert.equal(failing.failing, true);
  assert.equal(failing.slow_ms, undefined);
  assert.equal(slow.slow_ms, 6000);
  assert.equal(slow.failing, undefined);
  assert.deepEqual(rowsOf("slow-load", "orders"), base.tables.orders);
});

test("an old record: what grows is more than a year old", () => {
  const [first] = rowsOf("old-record", "orders");
  assert.ok(first);
  assert.ok(Date.parse(String(first.placed_at)) < Date.parse("2025-12-01"));
  assert.ok(String(first.due) < "2025-12-01");
  assert.equal(first.title, "Two teas");
});

test("a started state carries its flags into the world", () => {
  const states = generalStates(base, NOW);
  const failing = states["service-failing"];
  assert.ok(failing);
  const world = startWorld("service-failing", failing, NOW);
  assert.equal(world.failing, true);
  const slow = states["slow-load"];
  assert.ok(slow);
  assert.equal(startWorld("slow-load", slow, NOW).slow_ms, 6000);
  assert.equal(
    "failing" in startWorld("empty", states.empty ?? failing, NOW),
    false,
  );
});
