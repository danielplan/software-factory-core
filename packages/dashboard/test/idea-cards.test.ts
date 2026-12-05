import assert from "node:assert/strict";
import { test } from "node:test";

import type { Made } from "../src/extensions/explorations/board/history-rows.ts";
import {
  CARD_GAP,
  ideaCardId,
  laneOfIdea,
  placeOfCard,
  thingIdOf,
} from "../src/extensions/explorations/board/idea-cards.ts";
import {
  laneOf,
  type Lane,
} from "../src/extensions/explorations/board/lane.ts";

// Ideas compared are cards of their own, together in one group: the first
// card carries the path the team came from, each card runs its own idea,
// and the prototype stays one thing on the board.

type Version = NonNullable<Made["history"]>[number];

const at = "2026-12-04T10:00:00.000Z";
const way = (key: string) => ({ key, name: `Way ${key}`, difference: "" });

const prototype = (history: Version[]): Made => ({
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
});

const version = (commit: string, keys: string[] = []): Version => ({
  at,
  kind: commit === "1111111" ? "made" : "changed",
  commit,
  what: `Change ${commit.slice(0, 1)}`,
  ...(keys.length > 0 ? { variants: keys.map(way) } : {}),
});

const drawn = (lane: Lane) =>
  lane.boxes.map(
    (box) =>
      `${box.variant || "-"}@${String(box.lane)},${String(box.col)}${box.live ? "*" : ""}`,
  );

test("a card's id names the prototype and the idea, and leads back to it", () => {
  const id = ideaCardId("prototype-a", "B");
  assert.equal(thingIdOf(id), "prototype-a");
  assert.equal(thingIdOf("prototype-a"), "prototype-a");
  assert.equal(thingIdOf("note-1"), "note-1");
});

test("two ideas compared: each card runs one idea, in one row", () => {
  const lane = laneOf(
    prototype([version("1111111"), version("2222222", ["A", "B"])]),
    "X-1",
  );
  const first = laneOfIdea(lane, "A", true);
  const second = laneOfIdea(lane, "B", false);
  assert.deepEqual(drawn(first), ["A@0,0*"]);
  assert.deepEqual(drawn(second), ["B@0,0*"]);
  assert.deepEqual([first.variants, second.variants], [[], []]);
  assert.equal(first.fork, null);
});

test("ideas compared after a path: the first card carries the path", () => {
  const lane = laneOf(
    prototype([
      version("1111111"),
      version("2222222"),
      version("3333333", ["A", "B"]),
      {
        at,
        kind: "chose",
        what: "Chose B over A",
        kept: way("B"),
        over: [way("A")],
      },
      version("4444444", ["B", "C"]),
    ]),
    "X-1",
  );
  const first = laneOfIdea(lane, "B", true);
  assert.deepEqual(drawn(first), ["A@0,0", "B@0,1*"]);
  assert.equal(first.lines.length, 1);
  const second = laneOfIdea(lane, "C", false);
  assert.deepEqual(drawn(second), ["C@0,0*"]);
  assert.deepEqual(second.lines, []);
});

test("cards placed in a row from where the prototype was put", () => {
  const place = { x: 100, y: 50 };
  assert.deepEqual(placeOfCard(place, [300, 200], 0), place);
  assert.deepEqual(placeOfCard(place, [300, 200], 1), {
    x: 100 + 300 + CARD_GAP,
    y: 50,
  });
});
