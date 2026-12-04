import assert from "node:assert/strict";
import { test } from "node:test";

import type { Made } from "../src/extensions/explorations/board/history-rows.ts";
import {
  laneOf,
  type Lane,
} from "../src/extensions/explorations/board/lane.ts";
import {
  FRAMED,
  laneSize,
  laneWidth,
  TIP,
} from "../src/extensions/explorations/board/lane-size.ts";

// A prototype is one lane on the board, like a git graph: its versions
// left to right, a row for each line of work, variants forking it.

type Version = NonNullable<Made["history"]>[number];

const at = "2026-12-04T10:00:00.000Z";
const two = [
  { key: "A", name: "By text", difference: "a text message" },
  { key: "B", name: "By email", difference: "an email" },
];

const prototype = (history: Version[], more: Partial<Made> = {}): Made => ({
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

const made = (commit: string, more: Partial<Version> = {}): Version => ({
  at,
  kind: commit === "1111111" ? "made" : "changed",
  commit,
  what: `Change ${commit.slice(0, 1)}`,
  ...more,
});

// Each box as "commit:variant@lane,col" (live boxes marked with *).
const drawn = (lane: Lane) =>
  lane.boxes.map(
    (box) =>
      `${box.id.slice(0, 1)}:${box.variant}@${String(box.lane)},${String(box.col)}${box.live ? "*" : ""}`,
  );

test("one version, one way: one live box, no wider than a single card", () => {
  const lane = laneOf(prototype([made("1111111")]), "X-1");
  assert.deepEqual(drawn(lane), ["1:@0,0*"]);
  assert.deepEqual(lane.lines, []);
  assert.equal(lane.fork, null);
  assert.equal(laneWidth(lane), TIP.width + FRAMED);
  assert.ok(laneWidth(lane) <= 520);
});

test("a prototype not made yet is its live box, one a variant", () => {
  assert.deepEqual(drawn(laneOf(prototype([]), "X-1")), ["::@0,0*"]);
  const lane = laneOf(prototype([], { variants: two }), "X-1");
  assert.deepEqual(drawn(lane), ["::A@0,0*", "::B@1,0*"]);
  assert.deepEqual(lane.variants, ["A", "B"]);
});

test("three versions run left to right on one row, the newest live", () => {
  const lane = laneOf(
    prototype([made("1111111"), made("2222222"), made("3333333")]),
    "X-1",
  );
  assert.deepEqual(drawn(lane), ["1:@0,0", "2:@0,1", "3:@0,2*"]);
  assert.deepEqual(
    lane.lines.map((line) => `${line.from[0] ?? ""}>${line.to[0] ?? ""}`),
    ["1>2", "2>3"],
  );
});

test("exploring from an earlier version draws a new row off it", () => {
  const lane = laneOf(
    prototype(
      [
        made("1111111"),
        made("2222222"),
        made("3333333"),
        made("4444444", { on: "1111111" }),
      ],
      { startsFrom: "2222222" },
    ),
    "X-1",
  );
  assert.deepEqual(drawn(lane), ["1:@0,0", "2:@0,1", "3:@0,2", "4:@1,1*"]);
  assert.ok(
    lane.lines.some((line) => line.from[0] === "1" && line.to[0] === "4"),
  );
  assert.equal(lane.boxes[1]?.startsHere, true);
});

test("going back is a new version on top: the row goes on", () => {
  const lane = laneOf(
    prototype([
      made("1111111"),
      made("2222222"),
      { at, kind: "back", commit: "3333333", from: "1111111", what: "Back" },
    ]),
    "X-1",
  );
  assert.deepEqual(drawn(lane), ["1:@0,0", "2:@0,1", "3:@0,2*"]);
});

test("variants fork the lane: a row each from where they started, each tip live", () => {
  const lane = laneOf(
    prototype([
      made("1111111"),
      made("2222222"),
      made("3333333", { variants: two }),
      made("4444444", { variants: two }),
    ]),
    "X-1",
  );
  assert.deepEqual(drawn(lane), [
    "1:@0,0",
    "2:@0,1",
    "3:A@0,2",
    "3:B@1,2",
    "4:A@0,3*",
    "4:B@1,3*",
  ]);
  assert.deepEqual(lane.variants, ["A", "B"]);
  assert.equal(lane.fork, "2222222:");
  // Each variant's row joins its own versions; both start at the fork.
  const lines = lane.lines.map((line) => `${line.from}>${line.to}`);
  assert.ok(lines.includes("2222222:>3333333:A"));
  assert.ok(lines.includes("2222222:>3333333:B"));
  assert.ok(lines.includes("3333333:B>4444444:B"));
  const size = laneSize(lane);
  const fork = size.at.get("2222222:");
  assert.ok(fork && size.fork);
  assert.equal(size.fork.x > fork.x + fork.width, true);
  assert.equal(size.paths.length, lane.lines.length);
});

test("after a pick the lane is one row, the kept variant shown, the pick on the fork", () => {
  const lane = laneOf(
    prototype([
      made("1111111"),
      made("2222222", { variants: two }),
      {
        at,
        kind: "chose",
        what: "Chose B over A",
        kept: two[1],
        over: [two[0]!],
      },
      made("3333333", { variant: "B" }),
    ]),
    "X-1",
  );
  assert.deepEqual(drawn(lane), ["1:@0,0", "2:B@0,1", "3:@0,2*"]);
  assert.equal(lane.boxes[1]?.picked?.version.what, "Chose B over A");
  assert.equal(lane.fork, null);
  assert.deepEqual(lane.variants, []);
});

test("a long lane folds its oldest versions into a stub", () => {
  const commits = ["1", "2", "3", "4", "5", "6", "7"].map((one) =>
    one.repeat(7),
  );
  const lane = laneOf(prototype(commits.map((one) => made(one))), "X-1");
  assert.deepEqual(drawn(lane), ["4:@0,1", "5:@0,2", "6:@0,3", "7:@0,4*"]);
  assert.deepEqual(
    lane.folded.map((row) => row.number),
    [3, 2, 1],
  );
  assert.equal(lane.lines[0]?.from, "stub");
  assert.ok(laneSize(lane).at.has("stub"));
});
