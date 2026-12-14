import assert from "node:assert/strict";
import { test } from "node:test";

import { arrangeGroups, FRAME, roomForRow } from "../src/lib/group-layout.ts";

// The board by topic: a group's things packed inside its frame, under its
// title; loose things and groups laid out along the arrows; a box a person
// placed stays where it is, outside any frame.

const box = (id: string, group?: string, place?: { x: number; y: number }) => ({
  id,
  width: 176,
  height: 100,
  ...(group ? { group } : {}),
  ...(place ? { place } : {}),
});

test("a group's things sit inside its frame, under its title", async () => {
  const { places, frames } = await arrangeGroups(
    [
      box("problem"),
      box("note-1", "When it goes out"),
      box("note-2", "When it goes out"),
      box("note-3", "When it goes out"),
      box("note-4", "Who gets it"),
      box("note-5", "When it goes out", { x: 900, y: 900 }),
    ],
    [
      { id: "a", source: "problem", target: "note-1" },
      { id: "b", source: "note-1", target: "note-2" },
      { id: "c", source: "problem", target: "note-4" },
    ],
  );
  assert.deepEqual(
    frames.map((one) => one.title),
    ["When it goes out", "Who gets it"],
  );
  const frame = frames[0];
  assert.ok(frame);
  for (const id of ["note-1", "note-2", "note-3"]) {
    const at = places.get(id);
    assert.ok(at);
    assert.ok(at.x >= frame.x + FRAME.pad - 0.5);
    assert.ok(at.y >= frame.y + FRAME.title - 0.5);
    assert.ok(at.x + 176 <= frame.x + frame.width + 0.5);
    assert.ok(at.y + 100 <= frame.y + frame.height + 0.5);
  }
  // Placed by a person: where they put it, not in the frame.
  assert.deepEqual(places.get("note-5"), { x: 900, y: 900 });
  // The problem comes before the groups its arrows go to.
  assert.ok((places.get("problem")?.x ?? 0) < frame.x);
  assert.equal(places.has(frame.id), false);
});

// The ways of one choice (card #487): side by side in one row, or under each
// other in one column when the row does not fit, whatever Doodle's order
// of drawing or arrows.
const way = (id: string, width = 480) => ({
  id,
  width,
  height: id === "w-2" ? 300 : 260,
  ways: true,
});

test("the ways of one choice stand in one row, top aligned, in their order", async () => {
  const { places, frames } = await arrangeGroups(
    [box("idea"), way("w-1"), way("w-2"), way("w-3"), box("note-1")],
    [
      { id: "a", source: "idea", target: "w-1" },
      { id: "b", source: "w-2", target: "w-3" },
    ],
    2000,
  );
  assert.equal(frames.length, 0);
  const at = ["w-1", "w-2", "w-3"].map((id) => places.get(id));
  for (const one of at) assert.ok(one);
  const [first, second, third] = at as { x: number; y: number }[];
  assert.ok(first && second && third);
  assert.equal(first.y, second.y);
  assert.equal(second.y, third.y);
  assert.ok(second.x >= first.x + 480);
  assert.ok(third.x >= second.x + 480);
  // The arrow into the first way puts the row after the idea.
  assert.ok((places.get("idea")?.x ?? 0) < first.x);
});

test("when the row does not fit the board, the ways stand under each other in one column", async () => {
  const { places } = await arrangeGroups(
    [way("w-1"), way("w-2"), way("w-3")],
    [],
    1000,
  );
  const at = ["w-1", "w-2", "w-3"].map((id) => places.get(id));
  const [first, second, third] = at as { x: number; y: number }[];
  assert.ok(first && second && third);
  assert.equal(first.x, second.x);
  assert.equal(second.x, third.x);
  assert.ok(second.y >= first.y + 260);
  assert.ok(third.y >= second.y + 300);
});

test("a way a person moved stays where they put it, out of the row", async () => {
  const { places } = await arrangeGroups(
    [way("w-1"), { ...way("w-2"), place: { x: 50, y: 700 } }, way("w-3")],
    [],
    2000,
  );
  assert.deepEqual(places.get("w-2"), { x: 50, y: 700 });
  const first = places.get("w-1");
  const third = places.get("w-3");
  assert.ok(first && third);
  assert.equal(first.y, third.y);
});

test("the room for a row is the board's width, zoomed out as far as the view goes; unknown, a wide one", () => {
  assert.equal(roomForRow(0), roomForRow());
  assert.ok(roomForRow(1000) > 1000);
  assert.equal(roomForRow(1040), roomForRow(1060));
  assert.ok(roomForRow(1600) > roomForRow(1000));
});
