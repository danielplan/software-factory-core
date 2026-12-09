import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board } from "@software-factory/core";

import { chosenOn } from "../src/extensions/explorations/history.ts";
import { Refused } from "../src/refused.ts";
import { wayPrototype } from "../src/extensions/explorations/one-way.ts";
import {
  freeVariant,
  withVariant,
} from "../src/extensions/explorations/versions.ts";

const EMPTY: Board = { things: [], links: [] };
const WAY = {
  name: " A switch in settings ",
  difference: "As most apps have it.",
};

test("one obvious way is a prototype of that way alone: no choice, no arrow", () => {
  const made = wayPrototype(EMPTY, "X-3", WAY, "#settings");
  assert.equal(made.key, "A");
  assert.deepEqual(made.board.links, []);
  assert.ok(!made.board.things.some((one) => one.kind === "choice"));
  const [prototype] = made.board.things;
  assert.ok(prototype?.kind === "prototype");
  assert.equal(prototype.name, "A switch in settings");
  assert.equal(prototype.opens, "#settings");
  assert.equal(prototype.branch, "proto/X-3-a");
  assert.deepEqual(prototype.variants, [
    {
      key: "A",
      name: "A switch in settings",
      difference: "As most apps have it.",
    },
  ]);
  assert.equal(prototype.variant, "A");
});

test("a way while the exploration has its prototype is refused, with what to do instead", () => {
  const { board } = wayPrototype(EMPTY, "X-3", WAY);
  assert.throws(
    () => wayPrototype(board, "X-3", WAY),
    (error: unknown) =>
      error instanceof Refused && error.message.includes("newIdea"),
  );
});

test("another idea beside a one-way prototype is a variant, and keeping one marks no choice", () => {
  const { board } = wayPrototype(EMPTY, "X-3", WAY);
  const [made] = board.things;
  assert.ok(made?.kind === "prototype");
  const added = withVariant(made, {
    key: freeVariant(board, made),
    name: "A button on the page",
    difference: "Right where it is used.",
  });
  assert.equal(added.key, "B");
  const next: Board = { ...board, things: [added.made] };
  assert.deepEqual(chosenOn(next, added.made, "B"), next);
});
