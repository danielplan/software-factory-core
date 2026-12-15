import assert from "node:assert/strict";
import { test } from "node:test";

import type { SortGroup } from "../src/api/schemas/signals.ts";
import {
  handOffAll,
  isReady,
  readyOf,
} from "../src/extensions/signals/hand-off-ready.ts";

// A thing is ready to hand off when Sieve says its plan is clear; Hand off
// all sends only those, one after the other.

const group = (fields: object): SortGroup =>
  ({
    id: "a",
    kind: "handoff",
    plan: { steps: [] },
    ...fields,
  }) as unknown as SortGroup;

test("a thing to hand off with a plan is ready", () => {
  assert.equal(isReady(group({}), false), true);
});

test("a thing with no plan, one to explore, or one Bolt is still planning is not", () => {
  assert.equal(isReady(group({ plan: null }), false), false);
  assert.equal(isReady(group({ kind: "explore" }), false), false);
  assert.equal(isReady(group({}), true), false);
});

test("readyOf keeps only the ready things, in their order", () => {
  const things = [
    group({ id: "a" }),
    group({ id: "b", plan: null }),
    group({ id: "c", kind: "explore" }),
    group({ id: "d" }),
    group({ id: "e" }),
  ];
  assert.deepEqual(
    readyOf(things, ["e"]).map((one) => one.id),
    ["a", "d"],
  );
});

test("Hand off all hands off one at a time, in order", async () => {
  const seen: string[] = [];
  let running = 0;
  await handOffAll(["a", "b", "c"], async (id) => {
    running += 1;
    assert.equal(running, 1);
    await Promise.resolve();
    seen.push(id);
    running -= 1;
  });
  assert.deepEqual(seen, ["a", "b", "c"]);
});

test("Hand off all stops at the first thing that fails and says so", async () => {
  const seen: string[] = [];
  await assert.rejects(
    handOffAll(["a", "b", "c"], (id) => {
      seen.push(id);
      return id === "b" ? Promise.reject(new Error("no")) : Promise.resolve();
    }),
    /no/,
  );
  assert.deepEqual(seen, ["a", "b"]);
});
