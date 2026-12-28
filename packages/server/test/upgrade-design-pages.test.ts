// docs-by-topic: leave as it is (it names the old folders on purpose).
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { readCompany } from "@software-factory/core";

import { MIGRATIONS } from "../src/upgrade/migrations.ts";
import { designPagesNamed } from "../src/upgrade/design-pages.ts";

// 0.15.33: the upgrade names the design pages found in the usual places,
// once, and leaves a list the team wrote (even an empty one) as it is.

function factory(company: object, pages: string[]) {
  const project = mkdtempSync(join(tmpdir(), "upgrade-design-"));
  const root = join(project, "factory");
  const write = (path: string, text: string) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  };
  write(
    join(root, "factory.json"),
    JSON.stringify({ name: "Acme", ...company }),
  );
  for (const page of pages) write(join(project, page), "# Page\n");
  const design = () => {
    const read = readCompany(join(root, "factory.json"));
    assert.ok("company" in read);
    return read.company.design;
  };
  return { project, root, design };
}

test("the migration is part of 0.15.33", () => {
  assert.ok(
    MIGRATIONS.some(
      (m) => m.version === "0.15.33" && m.run === designPagesNamed,
    ),
  );
});

test("the pages found in the usual places are named, and said", () => {
  const { project, root, design } = factory({}, [
    "docs/reference/ui/buttons.md",
    "docs/reference/design-system.md",
  ]);
  const result = designPagesNamed({ project, root });
  assert.deepEqual(design(), [
    "docs/reference/design-system.md",
    "docs/reference/ui/buttons.md",
  ]);
  assert.deepEqual(result, {
    done: [
      "Named the design pages Doodle reads: docs/reference/design-system.md, docs/reference/ui/buttons.md.",
    ],
    left: [],
  });
});

test("the team's own list, even an empty one, stays; none found changes nothing", () => {
  const own = factory({ design: [] }, ["docs/design.md"]);
  assert.deepEqual(designPagesNamed(own), { done: [], left: [] });
  assert.deepEqual(own.design(), []);
  const none = factory({}, ["docs/notes.md"]);
  assert.deepEqual(designPagesNamed(none), { done: [], left: [] });
  assert.equal(none.design(), undefined);
});
