// docs-by-topic: leave as it is (it names the old folders on purpose).
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { lessonsNotAsked } from "../src/upgrade/lessons-not-asked.ts";

test("the upgrade takes the template's ask for lessons out, once, and leaves a team's words", () => {
  const root = mkdtempSync(join(tmpdir(), "lessons-"));
  const file = join(root, "AGENTS.md");
  writeFileSync(
    file,
    "- A convention or lesson of this company goes in the knowledge base (`docs/reference/conventions/`, `docs/reference/lessons/`); one that holds.\n",
  );
  assert.equal(lessonsNotAsked(root).done.length, 1);
  assert.equal(
    readFileSync(file, "utf8"),
    "- A convention of this company goes in the knowledge base (`docs/reference/conventions/`); one that holds.\n",
  );
  assert.deepEqual(lessonsNotAsked(root), { done: [], left: [] });

  writeFileSync(file, "Write every lesson down.\n");
  assert.deepEqual(lessonsNotAsked(root), { done: [], left: [] });
  assert.equal(readFileSync(file, "utf8"), "Write every lesson down.\n");
});
