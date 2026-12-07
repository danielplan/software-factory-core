import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { cardCopyIn } from "../src/prototypes/copies.ts";
import { sweepCopies } from "../src/extensions/factory/builder/sweep.ts";

const git = (...args: string[]) => run("git", args);

async function repository() {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "sweep-")));
  const origin = join(folder, "origin.git");
  const source = join(folder, "source");
  await git("init", "--quiet", "--bare", "-b", "main", origin);
  await git("clone", "--quiet", origin, source);
  writeFileSync(join(source, "README.md"), "An app");
  await git("-C", source, "add", ".");
  await git(
    "-C",
    source,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "-qm",
    "x",
  );
  await git("-C", source, "push", "--quiet", "origin", "HEAD:main");
  const copy = async (name: string, branch: string | null) => {
    const path = join(folder, name);
    mkdirSync(join(path, ".."), { recursive: true });
    await (branch
      ? git("-C", source, "worktree", "add", "--quiet", "-b", branch, path)
      : git("-C", source, "worktree", "add", "--quiet", "--detach", path));
    return path;
  };
  return { folder, source, copy };
}

test("a copy whose pull request is merged, with nothing in it and nothing running there, is taken away; its branch stays", async () => {
  const { source, copy } = await repository();
  const done = await copy("done", "done");
  // Installed packages are ignored files: they go with the copy.
  mkdirSync(join(done, "node_modules"));
  writeFileSync(join(done, ".gitignore"), "node_modules\n");
  writeFileSync(join(done, "node_modules", "big.js"), "x");
  await git("-C", done, "add", ".gitignore");
  await git(
    "-C",
    done,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "-qm",
    "ignore",
  );

  const swept = await sweepCopies({
    source,
    merged: (branch) => Promise.resolve(branch === "done"),
    inUse: () => Promise.resolve([]),
  });

  assert.deepEqual(swept.removed, [done]);
  assert.equal(existsSync(done), false);
  assert.match(await git("-C", source, "branch", "--list", "done"), /done/);
});

test("a merged copy with changes, or with a program running in it, is kept and said why", async () => {
  const { source, copy } = await repository();
  const changed = await copy("changed", "changed");
  writeFileSync(join(changed, "NEW.md"), "not committed");
  const running = await copy("running", "running");

  const swept = await sweepCopies({
    source,
    merged: () => Promise.resolve(true),
    inUse: () => Promise.resolve([join(running, "node_modules", ".bin")]),
  });

  assert.deepEqual(swept.removed, []);
  assert.deepEqual(
    swept.kept.map((one) => [one.path, one.why]),
    [
      [changed, "it has changes not committed"],
      [running, "a program is running in it"],
    ],
  );
  assert.ok(existsSync(changed) && existsSync(running));
});

test("a copy not merged yet, a detached one, a locked one and the factory's own are never touched", async () => {
  const { folder, source, copy } = await repository();
  const open = await copy("open", "open");
  const detached = await copy("detached", null);
  const locked = await copy("locked", "locked");
  await git("-C", source, "worktree", "lock", locked);
  const own = await copy("source-factory-copies/build", "factory/issue-1");
  const asked: string[] = [];

  const swept = await sweepCopies({
    source,
    merged: (branch) => {
      asked.push(branch);
      return Promise.resolve(branch !== "open");
    },
    leave: [join(folder, "source-factory-copies")],
    inUse: () => Promise.resolve([]),
  });

  assert.deepEqual(swept, { removed: [], kept: [] });
  assert.deepEqual(asked, ["open"]);
  for (const path of [open, detached, locked, own])
    assert.ok(existsSync(path), path);
});

test("a card's prototype among the factory's own copies goes once its pull request is merged", async () => {
  const { folder, source, copy } = await repository();
  const card = await copy("source-prototypes/issue-4", "factory/issue-4");
  const idea = await copy("source-prototypes/X-1/a", "proto/X-1-a");

  const swept = await sweepCopies({
    source,
    merged: () => Promise.resolve(true),
    leave: [join(folder, "source-prototypes")],
    sweptAnyway: (path) => cardCopyIn(source, path),
    inUse: () => Promise.resolve([]),
  });

  assert.deepEqual(swept.removed, [card]);
  assert.ok(existsSync(idea));
});

test("a branch whose merge can't be read counts as not merged", async () => {
  const { source, copy } = await repository();
  const path = await copy("offline", "offline");

  const swept = await sweepCopies({
    source,
    merged: () => Promise.reject(new Error("GitHub can't be reached")),
    inUse: () => Promise.resolve([]),
  });

  assert.deepEqual(swept, { removed: [], kept: [] });
  assert.ok(existsSync(path));
});

test("without being told, the sweep reads which folders programs run in", async () => {
  const { source, copy } = await repository();
  const path = await copy("here", "here");

  // This test's own process runs in the copy.
  const was = process.cwd();
  process.chdir(path);
  try {
    const swept = await sweepCopies({
      source,
      merged: () => Promise.resolve(true),
    });
    if (process.platform !== "win32") {
      assert.deepEqual(swept.removed, []);
      assert.ok(existsSync(path));
    }
  } finally {
    process.chdir(was);
  }
});
