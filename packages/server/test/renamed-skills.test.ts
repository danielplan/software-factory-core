import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { renamedSkills } from "../src/upgrade/renamed-skills.ts";

// The agents' ground rules name the build line's skills by their new names.

test("the old skill names in AGENTS.md become the new ones, once", () => {
  const root = mkdtempSync(join(tmpdir(), "factory-"));
  writeFileSync(
    join(root, "AGENTS.md"),
    "Routes `plan` → `build-test-first` → `review-structure` → `show-result` → `update-context`. Our own build-test-first notes.\n",
  );
  assert.deepEqual(renamedSkills(root).done.length, 1);
  assert.equal(
    readFileSync(join(root, "AGENTS.md"), "utf8"),
    "Routes `plan` → `build` → `try-it` → `demo`. Our own build-test-first notes.\n",
  );
  assert.deepEqual(renamedSkills(root), { done: [], left: [] });
});

test("the kobble skill is called use-factory in AGENTS.md, and the command keeps its name", () => {
  const root = mkdtempSync(join(tmpdir(), "factory-"));
  writeFileSync(
    join(root, "AGENTS.md"),
    "Ask the factory with the `kobble` skill: `npx software-factory kobble board`.\n",
  );
  assert.equal(renamedSkills(root).done.length, 1);
  assert.equal(
    readFileSync(join(root, "AGENTS.md"), "utf8"),
    "Ask the factory with the `use-factory` skill: `npx software-factory kobble board`.\n",
  );
});

test("a project's own guide nothing reads any more is kept, and said", () => {
  // As a project is laid out: the agents' skills beside the factory's folder,
  // and a guide an earlier upgrade moved aside inside it.
  const project = mkdtempSync(join(tmpdir(), "factory-"));
  const root = join(project, "factory");
  for (const guide of [
    join(project, ".claude", "skills", "check-feature"),
    join(root, "replaced-skills", "agents", "implement"),
  ])
    mkdirSync(guide, { recursive: true });
  const { done, left } = renamedSkills(root);
  assert.deepEqual(done, []);
  assert.equal(left.length, 2);
  assert.match(
    left[0] ?? "",
    /factory.replaced-skills.agents.implement.*build.docs.our-way\.md/,
  );
  assert.match(
    left[1] ?? "",
    /\.claude.skills.check-feature.*try-it.docs.our-way\.md/,
  );
});

test("without AGENTS.md there is nothing to do", () => {
  const root = mkdtempSync(join(tmpdir(), "factory-"));
  assert.deepEqual(renamedSkills(root), { done: [], left: [] });
});
