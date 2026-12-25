import assert from "node:assert/strict";
import { test } from "node:test";

import type { SortDone, SortGroup } from "../src/api/schemas/signals.ts";
import { justGone, withGone } from "../src/extensions/signals/leaving.ts";

// A signal slides away when it was handed off or dismissed: gone from the
// list and new in Done.

const group = (id: string) =>
  ({ id, title: `Title ${id}` }) as unknown as SortGroup;

const done = (id: string, did: SortDone["did"]): SortDone => ({
  did,
  id: null,
  title: `Title ${id}`,
  column: null,
  back: false,
});

const all = [group("a"), group("b"), group("c")];

test("the ones gone and new in Done go with a slide; the explored one went at the click", () => {
  const went = justGone(
    { groups: all, done: [] },
    {
      groups: [],
      done: [done("a", "card"), done("b", "exploration")],
    },
  );
  assert.deepEqual(
    went.map((one) => one.id),
    ["a"],
  );
});

test("one already in Done, or merged away, does not slide", () => {
  const before = { groups: all, done: [done("a", "dismissed")] };
  assert.deepEqual(justGone(before, { ...before, groups: [group("c")] }), []);
});

test("the ones going are shown where they were", () => {
  assert.deepEqual(
    withGone(
      [group("b")],
      [
        { group: group("c"), at: 2 },
        { group: group("a"), at: 0 },
      ],
    ).map((one) => one.id),
    ["a", "b", "c"],
  );
});
