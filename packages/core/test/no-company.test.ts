import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { GIT } from "@software-factory/knowledge-base";

// The core holds no company (AGENTS.md): the name of the company it grew out
// of, and its products' names, are nowhere in the repository.

const ROOT = join(import.meta.dirname, "..", "..", "..");
// Whole words only: "administrator" or "nanosecond" are fine.
const FORBIDDEN = /\b(santelmo|nano|driver|admin)\b/i;
const THIS_FILE = "packages/core/test/no-company.test.ts";

// What belongs to the project: the files git tracks, and new ones it does not
// ignore. Leftovers git ignores (a copy's scratch folder, a log, a build) are
// not part of the core.
function projectFiles(): string[] {
  const listed = execFileSync(
    GIT,
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { cwd: ROOT, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
  );
  // Not ours: installed packages, coverage reports, built output (dist, which
  // holds others' data files) and the lock file.
  const notOurs = new Set([
    "node_modules",
    "coverage",
    "dist",
    "package-lock.json",
  ]);
  return [...new Set(listed.split("\0").filter(Boolean))].filter(
    (path) =>
      !path.split("/").some((part) => notOurs.has(part)) &&
      existsSync(join(ROOT, path)),
  );
}

test("no company's name or products are in the core", () => {
  const files = projectFiles();
  assert.ok(files.length > 20);
  const found = files
    .filter((path) => path !== THIS_FILE)
    .flatMap((path) => {
      const word = FORBIDDEN.exec(readFileSync(join(ROOT, path), "utf8"))?.[0];
      return word ? [`${path}: ${word}`] : [];
    });
  assert.deepEqual(found, []);
});
