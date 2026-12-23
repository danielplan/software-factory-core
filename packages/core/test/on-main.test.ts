import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { workIsOnMain } from "../src/copies/on-main.ts";
import { run } from "../src/processes.ts";

process.env.GIT_AUTHOR_NAME = "t";
process.env.GIT_AUTHOR_EMAIL = "t@t";
process.env.GIT_COMMITTER_NAME = "t";
process.env.GIT_COMMITTER_EMAIL = "t@t";

async function repository() {
  const folder = mkdtempSync(join(tmpdir(), "on-main-"));
  const git = (...args: string[]) => run("git", ["-C", folder, ...args]);
  const commit = async (file: string, text: string) => {
    writeFileSync(join(folder, file), text);
    await git("add", ".");
    await git("commit", "--quiet", "-m", `${file}: ${text}`);
  };
  await run("git", ["init", "--quiet", "-b", "main", folder]);
  await commit("start", "start");
  await git("branch", "card");
  const onCard = async (file: string, text: string) => {
    await git("checkout", "--quiet", "card");
    await commit(file, text);
    await git("checkout", "--quiet", "main");
  };
  const asked = () => workIsOnMain(folder, "card", "main");
  return { git, commit, onCard, asked };
}

test("a branch without work of its own is not on main", async () => {
  const { commit, asked } = await repository();
  assert.equal(await asked(), false);
  await commit("other", "moved on");
  assert.equal(await asked(), false);
});

test("work squashed into main is on it, and no longer once reverted", async () => {
  const { git, onCard, asked } = await repository();
  await onCard("work", "done");
  assert.equal(await asked(), false);
  await git("merge", "--quiet", "--squash", "card");
  await git("commit", "--quiet", "-m", "Squashed");
  assert.equal(await asked(), true);
  await git("revert", "--no-edit", "HEAD");
  assert.equal(await asked(), false);
});

test("a merged branch counts until its merge is taken back out", async () => {
  const { git, onCard, commit, asked } = await repository();
  await onCard("work", "done");
  await commit("other", "moved on");
  await git("merge", "--quiet", "--no-ff", "--no-edit", "card");
  assert.equal(await asked(), true);
  await git("revert", "--no-edit", "-m", "1", "HEAD");
  assert.equal(await asked(), false);
});

test("a clash with main means the work is not on it", async () => {
  const { onCard, commit, asked } = await repository();
  await onCard("same", "card's words");
  await commit("same", "main's words");
  assert.equal(await asked(), false);
});
