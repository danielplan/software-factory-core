import assert from "node:assert/strict";
import { test } from "node:test";

import { arrangeGroups, FRAME } from "../src/lib/group-layout.ts";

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

// The ways of one choice, and the variants of one prototype (cards #487,
// #530): always under each other in one column, left aligned, in their
// order, whatever Doodle's order of drawing or arrows and however wide the
// board is.
const way = (id: string, width = 480) => ({
  id,
  width,
  height: id === "w-2" ? 300 : 260,
  ways: true,
});

test("the ways of one choice stand under each other in one column, in their order", async () => {
  const { places, frames } = await arrangeGroups(
    [box("idea"), way("w-1"), way("w-2"), way("w-3"), box("note-1")],
    [
      { id: "a", source: "idea", target: "w-1" },
      { id: "b", source: "w-2", target: "w-3" },
    ],
  );
  assert.equal(frames.length, 0);
  const at = ["w-1", "w-2", "w-3"].map((id) => places.get(id));
  const [first, second, third] = at as { x: number; y: number }[];
  assert.ok(first && second && third);
  assert.equal(first.x, second.x);
  assert.equal(second.x, third.x);
  assert.ok(second.y >= first.y + 260);
  assert.ok(third.y >= second.y + 300);
  // The arrow into the first way puts the column after the idea.
  assert.ok((places.get("idea")?.x ?? 0) < first.x);
});

test("a way a person moved stays where they put it, out of the column", async () => {
  const { places } = await arrangeGroups(
    [way("w-1"), { ...way("w-2"), place: { x: 50, y: 700 } }, way("w-3")],
    [],
  );
  assert.deepEqual(places.get("w-2"), { x: 50, y: 700 });
  const first = places.get("w-1");
  const third = places.get("w-3");
  assert.ok(first && third);
  assert.equal(first.x, third.x);
  assert.ok(third.y >= first.y + 260);
});

test("the variants of one prototype stand under each other in one column inside their group", async () => {
  const variant = (id: string) => ({
    ...box(id, "Prototype A"),
    width: 400,
    height: 500,
    stacked: true,
  });
  const { places, frames } = await arrangeGroups(
    [variant("A~A"), variant("A~B"), variant("A~C")],
    [],
  );
  const [first, second, third] = ["A~A", "A~B", "A~C"].map((id) =>
    places.get(id),
  ) as { x: number; y: number }[];
  assert.ok(first && second && third);
  assert.equal(first.x, second.x);
  assert.equal(second.x, third.x);
  assert.ok(second.y >= first.y + 500);
  assert.ok(third.y >= second.y + 500);
  const frame = frames[0];
  assert.ok(frame);
  assert.ok(third.y + 500 <= frame.y + frame.height + 0.5);
});
