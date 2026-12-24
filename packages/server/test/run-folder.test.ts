import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { type TestContext, test } from "node:test";

import {
  runFileSection,
  runFilesOf,
} from "../src/extensions/factory/builder/run-folder.ts";

// Where a card's run file is (card 756): a project may hold both
// `factory/runs/` and `runs/`, so the factory looks in both and tells the
// agents the full path.

function copyWith(t: TestContext, ...files: string[]): string {
  const copy = mkdtempSync(join(tmpdir(), "run-folder-"));
  t.after(() => {
    rmSync(copy, { recursive: true, force: true });
  });
  for (const file of files) {
    mkdirSync(dirname(join(copy, file)), { recursive: true });
    writeFileSync(join(copy, file), "x");
  }
  return copy;
}

test("a card's run files are found in both folders, the factory's first", (t) => {
  const copy = copyWith(
    t,
    "factory/runs/issue-7-list.md",
    "factory/runs/issue-7-feature-check.md",
    "factory/runs/issue-7-built.md",
    "factory/runs/issue-7-list.png",
    "factory/runs/issue-70-other.md",
    "runs/issue-7.md",
  );
  assert.deepEqual(runFilesOf(copy, 7), [
    join(copy, "factory", "runs", "issue-7-list.md"),
    join(copy, "runs", "issue-7.md"),
  ]);
  assert.deepEqual(runFilesOf(copy, 8), []);
});

test("an agent is told the run file's full path, wherever it is", (t) => {
  const copy = copyWith(t, "factory/runs/README.md", "runs/issue-7-list.md");
  const section = runFileSection(copy, 7);
  assert.match(section, /## The run file/);
  assert.ok(section.includes(`\`${join(copy, "runs", "issue-7-list.md")}\``));
});

test("with no run file yet, the agent is told the full path a new one goes to", (t) => {
  for (const [files, folder] of [
    [["factory/runs/README.md", "runs/README.md"], "factory/runs"],
    [["runs/README.md"], "runs"],
    [[], "factory/runs"],
  ] as const) {
    const copy = copyWith(t, ...files);
    const expected = join(copy, folder, "issue-7-short-name.md");
    assert.ok(runFileSection(copy, 7).includes(`\`${expected}\``), folder);
  }
});
