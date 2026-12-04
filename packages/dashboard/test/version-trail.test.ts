import assert from "node:assert/strict";
import { test } from "node:test";

import {
  BOX,
  GAP,
  prototypeWidth,
  STUB,
  trailOf,
} from "../src/extensions/explorations/board/version-trail.ts";
import {
  PROTOTYPE_WIDTH,
  type Made,
} from "../src/extensions/explorations/board/variant-cards.ts";

// A prototype's versions left to right, the newest (the current one, its
// card) on the right; an arrow into each from the one it was made on; the
// oldest folded into a stub once there are more than a few.

const at = "2026-12-04T10:00:00.000Z";

const prototype = (
  history: Made["history"],
  more: Partial<Made> = {},
): Made => ({
  id: "prototype-a",
  kind: "prototype",
  agreed: false,
  place: null,
  by: "kobold",
  key: "A",
  name: "Reminders",
  difference: "",
  branch: "proto/X-1-a",
  tests: [],
  history,
  ...more,
});

const version = (commit: string, more: Record<string, string> = {}) => ({
  at,
  kind: "changed" as const,
  commit,
  what: `Change ${commit}`,
  ...more,
});

test("one version: only the card; two: the earlier one beside it, an arrow between", () => {
  assert.equal(trailOf(prototype(undefined), "X-1").width, 0);
  const one = prototype([version("1111111")]);
  assert.equal(trailOf(one, "X-1").width, 0);
  assert.equal(prototypeWidth(one), PROTOTYPE_WIDTH);
  const two = prototype([version("1111111"), version("2222222")]);
  const trail = trailOf(two, "X-1");
  assert.equal(trail.boxes.length, 1);
  assert.equal(trail.current?.row.number, 2);
  assert.equal(trail.width, BOX + GAP);
  assert.deepEqual(trail.arrows, [{ from: 0, to: 1, folded: null }]);
  assert.equal(prototypeWidth(two), BOX + GAP + PROTOTYPE_WIDTH);
});

test("a version explored from an earlier one has its arrow from it; the one it starts from is marked", () => {
  const made = prototype(
    [
      version("1111111"),
      version("2222222"),
      { at, kind: "chose", what: "Chose B over A" },
      version("3333333", { on: "1111111" }),
      { ...version("4444444", { from: "2222222" }), kind: "back" as const },
    ],
    { startsFrom: "2222222" },
  );
  const trail = trailOf(made, "X-1");
  assert.deepEqual(
    trail.boxes.map((box) => [box.row.number, box.startsHere]),
    [
      [1, false],
      [2, true],
      [3, false],
    ],
  );
  // The choice made just before version 3 goes with it.
  assert.deepEqual(
    trail.boxes[2]?.choices.map((one) => one.version.what),
    ["Chose B over A"],
  );
  assert.deepEqual(trail.arrows, [
    { from: 0, to: 1, folded: null },
    { from: 0, to: 2, folded: null },
    { from: 1, to: 3, folded: null },
  ]);
});

test("more than three earlier versions: the oldest fold into a stub, arrows from it", () => {
  const made = prototype(
    ["1", "2", "3", "4", "5", "6"].map((n) => version(n.repeat(7))),
  );
  const trail = trailOf(made, "X-1");
  assert.deepEqual(
    trail.folded.map((row) => row.number),
    [2, 1],
  );
  assert.deepEqual(
    trail.boxes.map((box) => box.row.number),
    [3, 4, 5],
  );
  assert.equal(trail.slots[0]?.width, STUB);
  assert.equal(trail.width, STUB + GAP + 3 * (BOX + GAP));
  assert.deepEqual(trail.arrows, [
    { from: 0, to: 1, folded: 2 },
    { from: 1, to: 2, folded: null },
    { from: 2, to: 3, folded: null },
    { from: 3, to: 4, folded: null },
  ]);
});
