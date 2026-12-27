import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";

// `npm run test:file` (scripts/test-file.mjs): the files named, with the full
// run's limits and setup; never every file, and never a throwaway one a
// pattern happens to reach in a factory's scratch folder.

const repository = fileURLToPath(new URL("../../..", import.meta.url));

function testFile(...args: string[]) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  return spawnSync(
    process.execPath,
    [join(repository, "scripts", "test-file.mjs"), ...args],
    { cwd: repository, env, encoding: "utf8" },
  );
}

// A passing test, and a failing one in a scratch folder below the same folder.
function throwaway(t: TestContext): string {
  const scratch = join(repository, "factory", "scratch");
  mkdirSync(scratch, { recursive: true });
  const folder = mkdtempSync(join(scratch, "test-file-"));
  t.after(() => {
    rmSync(folder, { recursive: true, force: true });
  });
  const inner = join(folder, "copy", "factory", "scratch");
  mkdirSync(inner, { recursive: true });
  writeFileSync(
    join(folder, "good.test.mjs"),
    'import { test } from "node:test";\ntest("GOOD-ONE", () => { console.log("PLACES " + process.env.KOBBLE_COPY_PLACES); });\n',
  );
  writeFileSync(
    join(inner, "bad.test.mjs"),
    'import { test } from "node:test";\ntest("THROWAWAY", () => { throw new Error("no"); });\n',
  );
  return folder;
}

test("a named test file runs", (t) => {
  const run = testFile(join(throwaway(t), "good.test.mjs"));
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /GOOD-ONE/);
  // In this test's own copy places, so it never waits for free ones.
  const places = process.env.KOBBLE_COPY_PLACES ?? "";
  assert.ok(run.stdout.includes(`PLACES ${places}\n`), run.stdout);
});

test("without a file it refuses, rather than running every file", () => {
  for (const args of [[], ["--test-name-pattern=anything"]]) {
    const run = testFile(...args);
    assert.equal(run.status, 1);
    assert.match(run.stderr, /Name the test file/);
  }
});

test("a pattern leaves out what a scratch folder holds", (t) => {
  const folder = throwaway(t);
  const run = testFile(`${folder}/**/*.test.mjs`);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /GOOD-ONE/);
  assert.doesNotMatch(run.stdout, /THROWAWAY/);
});
