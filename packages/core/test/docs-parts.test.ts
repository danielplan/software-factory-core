import assert from "node:assert/strict";
import { test } from "node:test";

import { designRoots, partOfDoc } from "../src/index.ts";

// The six parts Kobble's Docs page sorts a project's docs/ into.

test("each folder of the knowledge base has its part", () => {
  const roots = designRoots(["docs/design/index.md"]);
  const part = (path: string) => partOfDoc(path, roots);
  assert.equal(part("design/components/button"), "design");
  assert.equal(part("features/factory/merging"), "features");
  assert.equal(part("lessons/index"), "lessons");
  assert.equal(part("built/conventions/web"), "built");
  assert.equal(part("built/index"), "built");
  assert.equal(part("guides/make-a-release"), "guides");
  assert.equal(part("decisions/0001-one"), "decisions");
});

test("a folder nobody knows is under How it's built, so nothing is hidden", () => {
  assert.equal(partOfDoc("runbooks/night", []), "built");
  assert.equal(partOfDoc("index", []), "built");
});

test("Design follows the design pages the factory names", () => {
  const roots = designRoots([
    "docs/brand/colours.md",
    "docs/design-system.md",
    "packages/web/src/index.css",
  ]);
  assert.equal(partOfDoc("brand/logo", roots), "design");
  assert.equal(partOfDoc("design-system", roots), "design");
  assert.equal(partOfDoc("design-systems-we-left", roots), "built");
  // The design folder is Design too, whatever the factory names.
  assert.equal(partOfDoc("design/index", roots), "design");
});

test("without design pages the usual folder is Design", () => {
  assert.equal(partOfDoc("design/index", designRoots([])), "design");
});
