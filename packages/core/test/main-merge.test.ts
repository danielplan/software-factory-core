import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { mergeMain } from "../src/copies/main-merge.ts";
import { run } from "../src/processes.ts";

// Seen on the build line: two cards built side by side each added a lesson
// at the end of the same page; bringing main in clashed there and cost a
// resolve session and a second sync.

const git = (cwd: string, ...args: string[]) =>
  run("git", ["-C", cwd, ...args]);

function write(root: string, file: string, text: string) {
  mkdirSync(join(root, file, ".."), { recursive: true });
  writeFileSync(join(root, file), text);
}

test("a lessons page that clashes keeps both lessons; any other clash stays", async () => {
  const root = mkdtempSync(join(tmpdir(), "lessons-"));
  await git(root, "init", "-q", "-b", "main");
  await git(root, "config", "user.email", "test@example.com");
  await git(root, "config", "user.name", "Test");
  const page = "docs/reference/lessons/web.md";
  write(root, page, "# Lessons\n\n- First.\n");
  write(root, "src/a.ts", "export const a = 1;\n");
  await git(root, "add", ".");
  await git(root, "commit", "-qm", "start");
  await git(root, "checkout", "-qb", "card");
  write(root, page, "# Lessons\n\n- First.\n- From the card.\n");
  write(root, "src/a.ts", "export const a = 2;\n");
  await git(root, "commit", "-qam", "card");
  await git(root, "checkout", "-q", "main");
  write(root, page, "# Lessons\n\n- First.\n- From main.\n");
  write(root, "src/a.ts", "export const a = 3;\n");
  await git(root, "commit", "-qam", "main");
  await git(root, "checkout", "-q", "card");
  const left = await mergeMain(root, "main", "main");

  assert.deepEqual(left, ["src/a.ts"]);
  const merged = readFileSync(join(root, page), "utf8");
  assert.match(merged, /- From the card\.\n/);
  assert.match(merged, /- From main\.\n/);
  assert.doesNotMatch(merged, /<<<<<<<|>>>>>>>/);
  assert.equal(
    (await git(root, "diff", "--name-only", "--diff-filter=U")).trim(),
    "src/a.ts",
  );
});

test("a single lessons.md page clashes the same way: both lessons stay", async () => {
  const root = mkdtempSync(join(tmpdir(), "lessons-"));
  await git(root, "init", "-q", "-b", "main");
  await git(root, "config", "user.email", "test@example.com");
  await git(root, "config", "user.name", "Test");
  const page = "kit/rules/lessons.md";
  write(root, page, "# Lessons\n\n- First.\n");
  await git(root, "add", ".");
  await git(root, "commit", "-qm", "start");
  await git(root, "checkout", "-qb", "card");
  write(root, page, "# Lessons\n\n- First.\n- From the card.\n");
  await git(root, "commit", "-qam", "card");
  await git(root, "checkout", "-q", "main");
  write(root, page, "# Lessons\n\n- First.\n- From main.\n");
  await git(root, "commit", "-qam", "main");
  await git(root, "checkout", "-q", "card");

  assert.deepEqual(await mergeMain(root, "main", "main"), []);
  const merged = readFileSync(join(root, page), "utf8");
  assert.match(merged, /- From the card\.\n/);
  assert.match(merged, /- From main\.\n/);
  assert.equal((await git(root, "status", "--porcelain")).trim(), "");
});
