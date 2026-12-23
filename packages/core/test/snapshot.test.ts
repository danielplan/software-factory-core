import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { putBack, run, snapshotOf, Workspace } from "../src/index.ts";

const BRANCH = "factory/issue-1";

async function project() {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "snapshot-")));
  const source = join(folder, "app");
  mkdirSync(source);
  const git = (at: string, ...args: string[]) =>
    run("git", ["-C", at, ...args]).then((out) => out.trim());
  await git(source, "init", "--quiet", "--initial-branch=main");
  await git(source, "config", "user.email", "test@example.com");
  await git(source, "config", "user.name", "Test");
  writeFileSync(join(source, "a.txt"), "one");
  await git(source, "add", ".");
  await git(source, "commit", "--quiet", "-m", "Start");
  await run("git", ["clone", "--quiet", "--bare", source, `${source}.git`]);
  await git(source, "remote", "add", "origin", `${source}.git`);
  await git(source, "fetch", "--quiet", "origin");
  const copy = new Workspace(
    { source, workspaces: join(folder, "copies"), baseBranch: "main" },
    "card-1",
  );
  await copy.prepareSharedBranch(BRANCH);
  return { source, copy, git };
}

test("a snapshot leaves the copy as it is, and puts everything back uncommitted", async () => {
  const { copy, git } = await project();
  writeFileSync(join(copy.path, "a.txt"), "two");
  writeFileSync(join(copy.path, "new.txt"), "new");
  const before = await git(copy.path, "status", "--porcelain");
  const made = await snapshotOf(copy.path, "Half done");
  assert.equal(await git(copy.path, "status", "--porcelain"), before);

  await git(copy.path, "reset", "--quiet", "--hard");
  await git(copy.path, "clean", "--quiet", "-fd");
  await putBack(copy.path, made, BRANCH);
  assert.equal(await git(copy.path, "status", "--porcelain"), before);
  assert.equal(readFileSync(join(copy.path, "new.txt"), "utf8"), "new");
});

test("when origin's branch went another way, the copy's uncommitted work is kept on a branch", async () => {
  const { source, copy, git } = await project();
  writeFileSync(join(copy.path, "half.txt"), "half");
  const tip = await git(copy.path, "rev-parse", "HEAD");
  writeFileSync(join(source, "a.txt"), "elsewhere");
  await git(source, "commit", "--quiet", "-am", "Elsewhere");
  await git(source, "push", "--quiet", "origin", `HEAD:refs/heads/${BRANCH}`);

  await copy.prepareSharedBranch(BRANCH);
  assert.equal(readFileSync(join(copy.path, "a.txt"), "utf8"), "elsewhere");
  assert.equal(existsSync(join(copy.path, "half.txt")), false);
  const kept = `${BRANCH}-kept-${tip.slice(0, 7)}`;
  assert.equal(await git(copy.path, "show", `${kept}:half.txt`), "half");
});
