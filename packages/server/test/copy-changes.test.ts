import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { changesIn } from "../src/copy-changes.ts";
import { sweepCopies } from "../src/extensions/factory/builder/sweep.ts";
import { homeOf } from "../src/prototypes/copies.ts";
import { tidyCopies } from "../src/prototypes/upkeep.ts";

// Installed packages are never unsaved work: a copy whose only change is a
// `node_modules` entry (a project's git may track a link by that name, which
// installing replaces with a folder) is as clean as one with none.

const git = (...args: string[]) => run("git", args);
const DAY = 24 * 3_600_000;

// A project whose git keeps a link named `node_modules` (and none ignoring it).
async function project() {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "changes-")));
  const source = join(folder, "shop");
  mkdirSync(join(source, "apps", "web"), { recursive: true });
  await git("-C", source, "init", "--quiet", "-b", "main");
  writeFileSync(join(source, "README.md"), "A shop");
  symlinkSync("elsewhere", join(source, "node_modules"));
  symlinkSync("elsewhere", join(source, "apps", "web", "node_modules"));
  await git("-C", source, "add", "-A");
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
  const copy = async (path: string, branch: string) => {
    const at = isAbsolute(path) ? path : join(folder, path);
    mkdirSync(join(at, ".."), { recursive: true });
    await git("-C", source, "worktree", "add", "--quiet", "-b", branch, at);
    return at;
  };
  return { folder, source, copy };
}

// What installing does to such a copy: the link goes, a folder takes its place.
function install(copy: string) {
  for (const where of [copy, join(copy, "apps", "web")]) {
    rmLink(join(where, "node_modules"));
    mkdirSync(join(where, "node_modules", "left-pad"), { recursive: true });
    writeFileSync(join(where, "node_modules", "left-pad", "index.js"), "x");
  }
}

function rmLink(path: string) {
  // A link is removed as a file.
  return run("rm", [path]).catch(() => undefined);
}

test("what is installed in a copy is not a change, a changed or new file still is", async () => {
  const { copy } = await project();
  const at = await copy("a", "a");
  await run("rm", [join(at, "node_modules")]);
  await run("rm", [join(at, "apps", "web", "node_modules")]);
  install(at);
  assert.equal(await changesIn(at), false);
  writeFileSync(join(at, "README.md"), "changed");
  assert.equal(await changesIn(at), true);
  await git("-C", at, "checkout", "--", "README.md");
  assert.equal(await changesIn(at), false);
  writeFileSync(join(at, "NEW.md"), "new");
  assert.equal(await changesIn(at), true);
});

test("the sweep takes a merged copy whose only change is its installed packages", async () => {
  const { source, copy } = await project();
  const at = await copy("merged", "merged");
  const kept = await copy("kept", "kept");
  await run("rm", [join(at, "node_modules")]);
  await run("rm", [join(at, "apps", "web", "node_modules")]);
  install(at);
  writeFileSync(join(kept, "README.md"), "changed");

  const swept = await sweepCopies({
    source,
    merged: () => Promise.resolve(true),
    inUse: () => Promise.resolve([]),
  });

  assert.deepEqual(swept.removed, [at]);
  assert.equal(existsSync(at), false);
  assert.deepEqual(
    swept.kept.map((one) => [one.path, one.why]),
    [[kept, "it has changes not committed"]],
  );
});

test("a prototype copy whose only change is its installed packages goes when due; one with a changed source file stays", async () => {
  const { source, copy } = await project();
  const clean = await copy(join(homeOf(source), "X-1", "a"), "proto/a");
  const changed = await copy(join(homeOf(source), "X-1", "b"), "proto/b");
  for (const at of [clean, changed]) {
    await run("rm", [join(at, "node_modules")]);
    await run("rm", [join(at, "apps", "web", "node_modules")]);
    install(at);
  }
  writeFileSync(join(changed, "README.md"), "changed");

  const tidied = await tidyCopies({
    project: source,
    finished: () => false,
    busy: () => false,
    days: () => 14,
    say: () => undefined,
    now: () => Date.now() + 30 * DAY,
    freeBytes: () => Number.POSITIVE_INFINITY,
    inUse: () => Promise.resolve([]),
  });

  assert.deepEqual(tidied.removed, [clean]);
  assert.equal(existsSync(changed), true);
});
