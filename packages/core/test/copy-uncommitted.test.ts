import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { run, Workspace } from "../src/index.ts";

test("a copy names the files with changes not committed yet, never its own settings files", async () => {
  const folder = mkdtempSync(join(tmpdir(), "uncommitted-"));
  const git = (...args: string[]) => run("git", args);
  const source = join(folder, "source");
  mkdirSync(source);
  await git("-C", source, "init", "--quiet", "-b", "main");
  writeFileSync(join(source, "README.md"), "An app");
  writeFileSync(join(source, ".env.example"), "PORT=3000\n");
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
  const copy = new Workspace(
    { source, workspaces: join(folder, "copies"), baseBranch: "main" },
    "proto",
  );
  await copy.prepareLocalBranch("proto/X-1-a");
  assert.deepEqual(await copy.uncommitted(), []);

  writeFileSync(join(copy.path, "README.md"), "Changed");
  writeFileSync(join(copy.path, "new.txt"), "New");
  mkdirSync(join(copy.path, "deep"));
  writeFileSync(join(copy.path, "deep", "more.txt"), "More");
  writeFileSync(join(copy.path, ".env.local"), "SECRET=1\n");
  assert.deepEqual(await copy.uncommitted(), [
    "README.md",
    "deep/more.txt",
    "new.txt",
  ]);

  await copy.commitAll("Kept");
  assert.deepEqual(await copy.uncommitted(), []);
});
