import assert from "node:assert/strict";
import { test } from "node:test";

import { boardSchema } from "../src/kobble/schemas.ts";
import { newVersion, shownVersion, versionShown } from "../src/index.ts";

const version = (title: string, content: string) => ({
  title,
  content,
  format: "html" as const,
  at: "2026-12-25T10:00:00Z",
  by: "kobold" as const,
});

const card = {
  id: "card-1",
  kind: "card" as const,
  agreed: false,
  place: null,
  by: "kobold" as const,
  title: "One",
  versions: [version("One", "<p>1</p>")],
  shown: 0,
};

void test("a card with no type fits the board", () => {
  const board = boardSchema.parse({ things: [card], links: [] });
  assert.equal(board.things[0]?.kind, "card");
});

void test("a change is a new version and no version is lost", () => {
  const two = newVersion(card, version("Two", "<p>2</p>"));
  assert.equal(two.title, "Two");
  assert.equal(two.versions.length, 2);
  const back = versionShown(two, 0);
  assert.equal(shownVersion(back).content, "<p>1</p>");
  assert.equal(back.title, "One");
  assert.equal(back.versions.length, 2);
  const forward = versionShown(back, 1);
  assert.equal(shownVersion(forward).content, "<p>2</p>");
});

void test("a change made on an older version keeps the later ones", () => {
  const two = newVersion(card, version("Two", "<p>2</p>"));
  const three = newVersion(versionShown(two, 0), version("Three", "<p>3</p>"));
  assert.deepEqual(
    three.versions.map((one) => one.title),
    ["One", "Two", "Three"],
  );
  assert.equal(three.shown, 2);
});

void test("a version that is not there is not shown", () => {
  assert.equal(versionShown(card, 4).shown, 0);
});
