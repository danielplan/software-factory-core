// docs-by-topic: leave as it is (it names the old folders on purpose).
import assert from "node:assert/strict";
import { test } from "node:test";

import { newPlace, SHAPE } from "../src/index.ts";

// Where the pages of the folders from before go.

test("each old folder has its new one, the most specific first", () => {
  assert.equal(
    newPlace("reference/ui/components/button.md"),
    "design/components/button.md",
  );
  assert.equal(newPlace("reference/brand/logo.md"), "design/brand/logo.md");
  assert.equal(
    newPlace("reference/features/factory/merging.md"),
    "features/factory/merging.md",
  );
  assert.equal(newPlace("reference/lessons"), "lessons");
  assert.equal(
    newPlace("reference/conventions/web.md"),
    "built/conventions/web.md",
  );
  assert.equal(newPlace("reference/uid.md"), "built/uid.md");
  assert.equal(newPlace("explanation/index.md"), "built/index.md");
  assert.equal(newPlace("tutorials/first.md"), "guides/first.md");
});

test("a page of the shape, and one in no old folder, stays", () => {
  for (const page of [...SHAPE, "decisions/0001-one.md", "sources/brief.md"])
    assert.equal(newPlace(page), null, page);
});
