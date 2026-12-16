import assert from "node:assert/strict";
import { test } from "node:test";

import type { SortGroup } from "../src/api/schemas/signals.ts";
import {
  bugsOf,
  canHandOff,
  handOffAll,
} from "../src/extensions/signals/hand-off-ready.ts";

// Only a bug is handed off, and not while Bolt is planning it; Hand off N
// bugs sends those, one after the other.

const group = (fields: object): SortGroup =>
  ({ id: "a", type: "bug", ...fields }) as unknown as SortGroup;

test("a bug can be handed off, a wish or feedback cannot, and not while Bolt is planning it", () => {
  assert.equal(canHandOff(group({}), false), true);
  assert.equal(canHandOff(group({ type: "wish" }), false), false);
  assert.equal(canHandOff(group({ type: "feedback" }), false), false);
  assert.equal(canHandOff(group({}), true), false);
});

test("a bug with no plan can still be handed off (the card is made without one)", () => {
  assert.equal(canHandOff(group({ plan: null }), false), true);
});

test("bugsOf keeps only the bugs that can go now, in their order", () => {
  const things = [
    group({ id: "a" }),
    group({ id: "b", type: "wish" }),
    group({ id: "c", type: "feedback" }),
    group({ id: "d" }),
    group({ id: "e" }),
  ];
  assert.deepEqual(
    bugsOf(things, ["e"]).map((one) => one.id),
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
