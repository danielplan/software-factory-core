import assert from "node:assert/strict";
import { test } from "node:test";

import type { Made } from "../src/extensions/explorations/board/history-rows.ts";
import {
  backTo,
  changesOf,
} from "../src/extensions/explorations/board/ideas.ts";
import {
  laneOf,
  type Lane,
} from "../src/extensions/explorations/board/lane.ts";
import {
  FRAMED,
  laneSize,
  laneWidth,
  PHONE_BOX,
  PHONE_TIP,
  TIP,
} from "../src/extensions/explorations/board/lane-size.ts";
import { FRAMES } from "../src/extensions/explorations/board/screen-kind.ts";

// The board shows ideas, not every change: small changes count on the idea
// the team is on; a new idea is a box of its own, compared side by side;
// keeping one drops the others; going back to an older idea is undo.

type Version = NonNullable<Made["history"]>[number];

const at = "2026-12-04T10:00:00.000Z";
const way = (key: string) => ({ key, name: `Way ${key}`, difference: "" });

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

const version = (
  commit: string,
  more: Partial<Version> = {},
  keys: string[] = [],
): Version => ({
  at,
  kind: commit === "1111111" ? "made" : "changed",
  commit,
  what: `Change ${commit.slice(0, 1)}`,
  ...(keys.length > 0 ? { variants: keys.map(way) } : {}),
  ...more,
});

const chose = (kept: string, over: string): Version => ({
  at,
  kind: "chose",
  what: `Chose ${kept} over ${over}`,
  kept: way(kept),
  over: [way(over)],
});

// Each box as "variant@lane,col" with its changes (live ones marked *).
const drawn = (lane: Lane) =>
  lane.boxes.map(
    (box) =>
      `${box.variant || "-"}@${String(box.lane)},${String(box.col)}:${String(box.idea ? changesOf(box.idea) : 0)}${box.live ? "*" : ""}`,
  );

test("one version: one live box, no wider than a single card", () => {
  const lane = laneOf(prototype([version("1111111")]), "X-1");
  assert.deepEqual(drawn(lane), ["-@0,0:0*"]);
  assert.equal(laneWidth(lane), TIP.width + FRAMED);
  assert.ok(laneWidth(lane) <= 520);
});

test("a prototype not made yet is its live box, one a variant", () => {
  assert.deepEqual(drawn(laneOf(prototype([]), "X-1")), ["-@0,0:0*"]);
  const two = laneOf(prototype([], { variants: [way("A"), way("B")] }), "X-1");
  assert.deepEqual(drawn(two), ["A@0,0:0*", "B@1,0:0*"]);
});

test("small changes don't make a new box: they count on the idea", () => {
  const lane = laneOf(
    prototype([version("1111111"), version("2222222"), version("3333333")]),
    "X-1",
  );
  assert.deepEqual(drawn(lane), ["-@0,0:2*"]);
  assert.deepEqual(lane.lines, []);
});

const compared = [
  version("1111111"),
  version("2222222"),
  version("3333333", {}, ["A", "B"]),
];

test("a new idea next to the one the team is on: both live, side by side", () => {
  const lane = laneOf(prototype(compared), "X-1");
  assert.deepEqual(drawn(lane), ["A@0,0:2*", "B@1,0:0*"]);
  assert.deepEqual(lane.variants, ["A", "B"]);
});

test("keeping the new idea: the one it was compared with stays behind it", () => {
  const lane = laneOf(
    prototype([...compared, chose("B", "A"), version("4444444")]),
    "X-1",
  );
  assert.deepEqual(drawn(lane), ["A@0,0:2", "-@0,1:1*"]);
  assert.equal(lane.boxes[1]?.idea?.picked?.version.what, "Chose B over A");
  assert.equal(lane.lines.length, 1);
  assert.equal(lane.fork, null);
});

test("keeping the idea the team was on drops the new one", () => {
  const lane = laneOf(prototype([...compared, chose("A", "B")]), "X-1");
  assert.deepEqual(drawn(lane), ["-@0,0:2*"]);
});

test("going back to an older idea is undo: every idea after it goes", () => {
  const lane = laneOf(
    prototype([
      ...compared,
      chose("B", "A"),
      version("4444444"),
      { ...version("5555555"), kind: "back", from: "2222222" },
    ]),
    "X-1",
  );
  assert.deepEqual(drawn(lane), ["-@0,0:3*"]);
});

test("ideas compared after a path fork the lane from its last idea", () => {
  const lane = laneOf(
    prototype([
      ...compared,
      chose("B", "A"),
      version("4444444", {}, ["B", "C"]),
    ]),
    "X-1",
  );
  assert.deepEqual(drawn(lane), ["A@0,0:2", "B@0,1:1*", "C@1,1:0*"]);
  assert.equal(lane.fork, lane.boxes[0]?.id);
  const size = laneSize(lane);
  const fork = size.at.get(lane.fork);
  assert.ok(fork && size.fork && size.fork.x > fork.x + fork.width);
});

test("an old history, a box a version, reads as ideas", () => {
  // Made with two ways, B kept, changed, gone back to the first version
  // (both ways again), A kept, explored from an older version.
  const lane = laneOf(
    prototype([
      version("1111111", {}, ["A", "B"]),
      chose("B", "A"),
      version("2222222", { variant: "B" }),
      version("3333333", { variant: "B" }),
      { ...version("4444444", {}, ["A", "B"]), kind: "back", from: "1111111" },
      chose("A", "B"),
      version("5555555", { variant: "A" }),
      version("6666666", { variant: "B", on: "2222222" }),
    ]),
    "X-1",
  );
  // B was the idea the team was on; A came back as a new idea and was kept.
  assert.deepEqual(drawn(lane), ["B@0,0:3", "-@0,1:2*"]);
});

test("a long path folds its oldest ideas into a stub", () => {
  const keys = ["A", "B", "C", "D", "E", "F", "G"];
  const history: Version[] = [version("1111111", { variant: "A" })];
  keys.slice(1).forEach((key, at) => {
    const before = keys[at] ?? "";
    history.push(
      version(String(at + 2).repeat(7), {}, [before, key]),
      chose(key, before),
    );
  });
  const lane = laneOf(prototype(history), "X-1");
  assert.equal(lane.folded.length, 3);
  assert.deepEqual(
    lane.boxes.map((box) => `${String(box.col)}${box.live ? "*" : ""}`),
    ["1", "2", "3", "4*"],
  );
  assert.equal(lane.lines[0]?.from, "stub");
  assert.ok(laneSize(lane).at.has("stub"));
});

test("an idea with one way keeps its letter when a new idea joins it", () => {
  const lane = laneOf(
    prototype([
      version("1111111", {}, ["B"]),
      version("2222222", {}, ["B"]),
      version("3333333", {}, ["A", "B"]),
    ]),
    "X-1",
  );
  assert.deepEqual(drawn(lane), ["A@0,0:0*", "B@1,0:2*"]);
});

test("going back to a version two ideas share compares them again, undoing nothing", () => {
  const lane = laneOf(
    prototype([
      version("1111111", {}, ["B"]),
      version("2222222", {}, ["A", "B"]),
      chose("A", "B"),
      version("3333333", {}, ["A"]),
      { ...version("4444444", {}, ["A", "B"]), kind: "back", from: "2222222" },
    ]),
    "X-1",
  );
  assert.deepEqual(drawn(lane), ["B@0,0:1", "A@0,1:2*", "B@1,1:0*"]);
});

test("going back to an idea brings it back on its own, not compared again", () => {
  const lane = laneOf(
    prototype([
      version("1111111", {}, ["B"]),
      version("2222222", {}, ["B"]),
      version("3333333", {}, ["A", "B"]),
      chose("A", "B"),
    ]),
    "X-1",
  );
  const before = lane.boxes[0]?.idea;
  assert.ok(before);
  assert.equal(backTo(before).version.commit, "2222222");
});

test("a phone app's lane: narrow, tall boxes that fit a phone's screen", () => {
  const made = prototype(
    [version("1111111"), version("2222222", {}, ["A", "B"])],
    {
      screen: "phone",
    },
  );
  const lane = laneOf(made, "X-1");
  const size = laneSize(lane, made.screen);
  const phone = FRAMES.phone.shown;
  assert.deepEqual(phone, { width: 207, height: 434 });
  // The phone and its buttons fill the live box, no empty band under them.
  assert.ok(PHONE_TIP.width >= phone.width);
  assert.equal(PHONE_TIP.height, phone.height + 6 + 30);
  for (const box of lane.boxes)
    assert.deepEqual(
      {
        width: size.at.get(box.id)?.width,
        height: size.at.get(box.id)?.height,
      },
      box.live ? PHONE_TIP : PHONE_BOX,
    );
  // The ideas compared stand side by side, in one row of phones.
  assert.equal(size.height, PHONE_TIP.height);
  assert.equal(laneWidth(lane, "phone"), 2 * PHONE_TIP.width + 36 + FRAMED);
  // On a computer's screen they stay one above the other.
  assert.ok(laneSize(lane).height > TIP.height);
  // A computer's page keeps its shape on the card.
  const desktop = FRAMES.desktop;
  assert.equal(desktop.shown.width, TIP.width);
  assert.equal(desktop.page.width * desktop.scale, desktop.shown.width);
});

test("phone ideas compared after a path: side by side, a line over the first into the next", () => {
  const lane = laneOf(
    prototype([
      ...compared,
      chose("B", "A"),
      version("4444444", {}, ["B", "C"]),
    ]),
    "X-1",
  );
  const size = laneSize(lane, "phone");
  const [kept, b, c] = lane.boxes.map((box) => size.at.get(box.id));
  assert.ok(kept && b && c);
  assert.deepEqual([b.y, c.y], [0, 0]);
  assert.ok(c.x > b.x + b.width);
  // Into B straight on; into C over B's top and down into C.
  const [intoB, intoC] = size.paths.slice(-2).map((one) => one.d);
  assert.match(intoB ?? "", /^M [\d.]+ 56 H [\d.]+$/);
  assert.match(intoC ?? "", / V 0$/);
  assert.equal(size.fork?.x, kept.x + kept.width + 18);
});
