import assert from "node:assert/strict";
import { test } from "node:test";

import { toolsIn, treeOf } from "../src/extensions/signals/sieve-tree.ts";
import { stepTo } from "../src/extensions/signals/step-to.ts";
import { wayOf } from "../src/extensions/signals/way-out.ts";

// Arranging the tickets, how each leaves, and what the Sieve panel shows.

test("a ticket moves a step up or down, and stays put at either end", () => {
  const list = ["a", "b", "c"];
  assert.equal(stepTo(list, "b", -1), "a");
  assert.equal(stepTo(list, "a", 1), "c");
  assert.equal(stepTo(list, "b", 1), null);
  assert.equal(stepTo(list, "a", -1), undefined);
  assert.equal(stepTo(list, "c", 1), undefined);
  assert.equal(stepTo(list, "z", 1), undefined);
});

test("a ticket leaves the way Sieve said, else by its type", () => {
  assert.equal(wayOf({ type: "bug" }), "clear");
  assert.equal(wayOf({ type: "wish" }), "open");
  assert.equal(wayOf({ type: "bug", way: "open" }), "open");
  assert.equal(wayOf({ type: "wish", way: "easy" }), "easy");
});

test("Sieve's files become a tree, and its tools are read from its table", () => {
  const file = (name: string) => ({ name, text: "", own: false });
  const tree = treeOf(["SKILL.md", "docs/a.md", "docs/b.md"].map(file));
  assert.deepEqual(
    tree.map((one) => one.name),
    ["SKILL.md", "docs"],
  );
  const docs = tree[1];
  assert.ok(docs && "files" in docs);
  assert.deepEqual(
    docs.files.map((one) => one.name),
    ["a.md", "b.md"],
  );
  assert.deepEqual(
    toolsIn("| Tool | Does |\n| --- | --- |\n| **read** | Opens one |\n"),
    [{ name: "read", what: "Opens one" }],
  );
});
