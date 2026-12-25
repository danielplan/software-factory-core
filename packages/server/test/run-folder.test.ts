import assert from "node:assert/strict";
import { test } from "node:test";

import { isRunFile } from "../src/extensions/factory/builder/run-folder.ts";

// Which files are a card's run files: old runs stay readable.

test("a card's run files are its own, not the factory's beside them", () => {
  for (const name of ["issue-7.md", "issue-7-list.md"])
    assert.ok(isRunFile(name, 7), name);
  for (const name of [
    "issue-7-feature-check.md",
    "issue-7-built.md",
    "issue-7-list.png",
    "issue-70-other.md",
  ])
    assert.ok(!isRunFile(name, 7), name);
});
