import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { run, Workspace } from "../src/index.ts";

// A copy makes its settings file from an example of any usual name
// (.env.example, .env.sample, .env.template), never from the owner's (#442).

test("a copy's settings files are made from a sample and a template too", async () => {
  const folder = mkdtempSync(join(tmpdir(), "copy-names-"));
  const git = (...args: string[]) => run("git", args);
  const origin = join(folder, "origin.git");
  const source = join(folder, "source");
  await git("init", "--quiet", "--bare", "-b", "main", origin);
  await git("clone", "--quiet", origin, source);
  mkdirSync(join(source, "api"));
  writeFileSync(join(source, "api", ".env.sample"), "KEY=sample\n");
  writeFileSync(join(source, "api", ".env.stage.template"), "KEY=template\n");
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
  // The owner's own settings, which a copy never gets.
  writeFileSync(join(source, "api", ".env"), "SECRET=1\n");

  const copy = new Workspace(
    { source, workspaces: join(folder, "copies"), baseBranch: "main" },
    "plans",
  );
  await copy.prepareReadOnly();
  const own = (name: string) => join(copy.path, "api", name);
  assert.equal(readFileSync(own(".env"), "utf8"), "KEY=sample\n");
  assert.equal(readFileSync(own(".env.stage"), "utf8"), "KEY=template\n");
  assert.equal(existsSync(own(".env.sample")), true);
  assert.equal(existsSync(own(".env.stage.template")), true);
});
