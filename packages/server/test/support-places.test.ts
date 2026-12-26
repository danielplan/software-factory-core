// What Sprocket is told is there comes from the running app: the pages under
// the addresses people see, what is installed and what is not; and its own
// files, where a project's page replaces Kobble's.

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { ADDRESSES } from "../src/kobble/support-places.ts";
import { guideFiles } from "../src/skill-folder.ts";

test("the addresses Sprocket links are the ones the page has", () => {
  const routes = readFileSync(
    join(import.meta.dirname, "../../dashboard/src/lib/routes.ts"),
    "utf8",
  );
  const from = routes.indexOf("{", routes.indexOf("const ADDRESSES"));
  const block = routes.slice(from + 1, routes.indexOf("}", from));
  const theirs = Object.fromEntries(
    block
      .split(",")
      .map((line) => line.replaceAll('"', "").split(":"))
      .filter((pair) => pair.length === 2)
      .map((pair) => pair.map((word) => word.trim())),
  ) as Record<string, string>;
  assert.deepEqual(theirs, ADDRESSES);
});

test("a project's own page replaces Sprocket's", () => {
  const factory = mkdtempSync(join(tmpdir(), "sprocket-"));
  mkdirSync(join(factory, "sprocket", "docs"), { recursive: true });
  writeFileSync(join(factory, "sprocket", "docs", "our-way.md"), "Ours.");
  const files = guideFiles(factory, "sprocket");
  assert.deepEqual(
    files.map((one) => [one.name, one.own]),
    [
      ["SKILL.md", false],
      ["docs/our-way.md", true],
      ["tools.md", false],
    ],
  );
  assert.equal(files[1]?.text, "Ours.");
});
