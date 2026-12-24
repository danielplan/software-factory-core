import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { GIT } from "@software-factory/knowledge-base";

import {
  copyProblem,
  homeOf,
  removeIdeaCopies,
} from "../src/prototypes/copies.ts";
import { versionWorkspace } from "../src/prototypes/workspace.ts";
import { inGit } from "./git-project.ts";

// An exploration's copies go once it is handed off or dropped; its branches
// stay.

test("an exploration's copies and what was left beside them are removed; its branch stays", async () => {
  const project = join(mkdtempSync(join(tmpdir(), "copies-")), "shop");
  mkdirSync(project);
  writeFileSync(join(project, "README.md"), "Shop\n");
  inGit(project);
  const git = (...args: string[]) =>
    execFileSync(GIT, args, { cwd: project, encoding: "utf8" });
  const copy = join(homeOf(project), "X-1", "a");
  git("worktree", "add", "--quiet", "-b", "proto/X-1-a", copy, "main");
  mkdirSync(join(homeOf(project), "X-1", "a-demo"));
  await removeIdeaCopies(project, "X-1");
  assert.equal(existsSync(join(homeOf(project), "X-1")), false);
  assert.match(git("branch", "--list", "proto/X-1-a"), /proto\/X-1-a/);
  assert.doesNotMatch(git("worktree", "list"), /X-1/);
  // Nothing there, or a name that is not one: nothing happens.
  await removeIdeaCopies(project, "X-2");
  await removeIdeaCopies(project, "../shop");
  assert.ok(existsSync(project));
});

test("a copy that could not be made is not left behind, so it is never taken for the version", async () => {
  const project = join(mkdtempSync(join(tmpdir(), "copies-")), "shop");
  mkdirSync(project);
  writeFileSync(join(project, "README.md"), "Shop\n");
  inGit(project);
  const git = (...args: string[]) =>
    execFileSync(GIT, args, { cwd: project, encoding: "utf8" });
  // The version's branch is checked out somewhere else already.
  const elsewhere = join(project, "..", "elsewhere");
  git("worktree", "add", "--quiet", "-b", "proto/X-1-a", elsewhere, "main");
  const folder = join(homeOf(project), "X-1", "a");
  await assert.rejects(
    versionWorkspace(project, {
      name: "Prototype A",
      folder,
      branch: "proto/X-1-a",
      env: {},
    }),
    /could not be made/,
  );
  assert.equal(existsSync(folder), false);
});

test("why a copy could not be made is said in plain words", () => {
  const raw = (why: string) =>
    `git -C /tmp/acme worktree failed: fatal: ${why}`;
  assert.match(
    copyProblem(
      raw("not a git repository (or any of the parent directories): .git"),
      "main",
    ),
    /^the project folder is not a git repository yet\./,
  );
  assert.match(
    copyProblem(raw("invalid reference: main"), "main"),
    /no “main” branch to start from yet/,
  );
  assert.equal(
    copyProblem(`${raw("something odd")}\nhint: one\nfatal: disk full`, "main"),
    "disk full",
  );
});

test("a dropped exploration's unsaved and unpushed work is on the code host before its copy goes", async () => {
  const project = join(mkdtempSync(join(tmpdir(), "copies-")), "shop");
  mkdirSync(project);
  writeFileSync(join(project, "README.md"), "Shop\n");
  const origin = inGit(project);
  const git = (cwd: string, ...args: string[]) =>
    execFileSync(GIT, args, { cwd, encoding: "utf8" });
  const copy = join(homeOf(project), "X-1", "a");
  git(project, "worktree", "add", "--quiet", "-b", "proto/X-1-a", copy, "main");
  writeFileSync(join(copy, "idea.txt"), "unfinished\n");
  // The code host cannot be reached: the copy stays, with why.
  git(project, "remote", "set-url", "origin", `${origin}-gone`);
  const kept = await removeIdeaCopies(project, "X-1");
  assert.deepEqual(
    kept.map((one) => one.path),
    [copy],
  );
  assert.match(kept[0]?.why ?? "", /could not be pushed to proto\/X-1-a/);
  assert.ok(existsSync(copy));
  git(project, "remote", "set-url", "origin", origin);

  assert.deepEqual(await removeIdeaCopies(project, "X-1"), []);
  assert.equal(existsSync(copy), false);
  assert.equal(git(origin, "show", "proto/X-1-a:idea.txt"), "unfinished\n");
});
