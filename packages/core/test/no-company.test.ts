import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { GIT } from "@software-factory/knowledge-base";

// The core holds no company (AGENTS.md): the name of the company it grew out
// of, and its products' names, are nowhere in the repository.

const ROOT = join(import.meta.dirname, "..", "..", "..");
// Whole words only: "administrator" or "nanosecond" are fine.
// Branded names are capitalised; generic words such as driver and admin are not.
const FORBIDDEN = /\b(Santelmo|Nano|Driver|Admin)\b/;
const THIS_FILE = "packages/core/test/no-company.test.ts";

// The repository's files: what git keeps, or would keep. What it ignores
// (installed packages, built output, agents' scratch files) is not ours.
function repositoryFiles(): string[] {
  const listed = execFileSync(
    GIT,
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  return listed
    .split("\0")
    .filter((path) => path !== "" && !path.endsWith("package-lock.json"))
    .filter((path) =>
      statSync(join(ROOT, path), { throwIfNoEntry: false })?.isFile(),
    );
}

test("no company's name or products are in the core", () => {
  const files = repositoryFiles();
  assert.ok(files.length > 20);
  const found = files
    .filter((path) => path !== THIS_FILE)
    .flatMap((path) => {
      const word = FORBIDDEN.exec(readFileSync(join(ROOT, path), "utf8"))?.[0];
      return word ? [`${path}: ${word}`] : [];
    });
  assert.deepEqual(found, []);
});
