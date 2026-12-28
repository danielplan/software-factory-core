// The one rule for a check whose failing tests may be unreliable (a flaky
// test, or Node itself crashing in a test file): their files run again alone,
// with the product's command for one test file (commands.testFile). Only a
// test runner's own marks count as a failing test (test-marks.ts), and only
// when they name everything that failed, so a failing linter or type check is
// never taken for one. A card's checks (the Factory's unreliable.ts) and
// Kobble's own upgrade (updates/upgrade-checks.ts) both go by it.

import { existsSync } from "node:fs";
import { relative, resolve, sep } from "node:path";

import { realShell, type Shell } from "./shell.ts";
import { readFailures, type FailedTest } from "./test-marks.ts";

export type AloneOptions = {
  copy: string;
  // The files the work being checked changed.
  changed: string[];
  shell?: Shell;
  onActivity: (line: string) => void;
};

// A check that failed, with what it said.
export type FailedCheck = {
  folder: string;
  output: string;
  testFile?: string;
  env?: Record<string, string>;
};

export type InCopy = FailedTest & { path: string };

// More failing files than this is not one unreliable test.
const MOST_FILES = 5;

// The check's failed tests, when they are all that failed and their files
// pass alone; else null.
export async function passedAlone(
  options: AloneOptions,
  check: FailedCheck,
): Promise<InCopy[] | null> {
  if (!check.testFile) return null;
  const tests = testsOf(options, check);
  if (tests === null || !(await filesPass(options, check, tests))) return null;
  return tests;
}

// The failed tests with where their files are; null when the check does not
// qualify: no test named, more failed than was read, a changed file or one
// that is not found, or too many.
function testsOf(
  { copy, changed }: AloneOptions,
  check: FailedCheck,
): InCopy[] | null {
  const { tests: read, all } = readFailures(check.output);
  if (!all) return null;
  const tests: InCopy[] = [];
  for (const one of read) {
    // Named from the product's folder or from the copy's top.
    const path = [check.folder, copy]
      .map((folder) => resolve(folder, one.file))
      .find((file) => existsSync(file));
    if (!path) return null;
    const file = relative(copy, path).split(sep).join("/");
    if (file.startsWith("..") || changed.includes(file)) return null;
    tests.push({ ...one, file, path });
  }
  const files = new Set(tests.map((one) => one.file));
  return files.size === 0 || files.size > MOST_FILES ? null : tests;
}

async function filesPass(
  options: AloneOptions,
  check: FailedCheck,
  tests: InCopy[],
): Promise<boolean> {
  const shell = options.shell ?? realShell;
  const files = new Map(tests.map((one) => [one.file, one.path]));
  for (const [file, path] of files) {
    options.onActivity(`A test failed in ${file}: running it again alone`);
    const command = (check.testFile ?? "").replaceAll(
      "{file}",
      JSON.stringify(path),
    );
    const again = await shell(check.folder, command, check.env);
    if (!again.ok) return false;
  }
  return true;
}
