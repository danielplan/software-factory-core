import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { KobbleStore } from "@software-factory/core";

import { versionCopy } from "../src/prototypes/copies.ts";
import { versionWorkspace } from "../src/prototypes/workspace.ts";
import type { PrototypeMode, VersionRun } from "../src/prototypes/mode.ts";
import {
  MainCatchUp,
  notBroughtIn,
} from "../src/extensions/explorations/main-catch-up.ts";
import { git, inGit } from "./git-project.ts";

// A prototype starts on the newest main: merged into its branch (never
// rebased) before it starts, not while Doodle builds it or a persona tests
// it, and given up, said once, when it clashes.

type Made = { making: boolean; state: VersionRun["state"] };

function setting(made: Made = { making: false, state: "stopped" }) {
  const project = join(mkdtempSync(join(tmpdir(), "catch-up-")), "shop");
  mkdirSync(project);
  writeFileSync(join(project, "page.txt"), "Shop\n");
  inGit(project);
  const copy = versionCopy(project, "X-7", "a", "proto/X-7-a");
  const heard: string[] = [];
  const started: string[] = [];
  const mode = {
    runOf: () => made,
    set: (_idea: string, _key: string, change: Partial<Made>) => {
      Object.assign(made, change);
    },
    copyOf: () => copy,
    stop: async () => {
      made.state = "stopped";
    },
    start: async () => {
      started.push("start");
      made.state = "running";
    },
  } as unknown as PrototypeMode;
  const store = {
    board: () => ({ things: [], links: [] }),
    get: (_kind: string, id: string) => ({ id }),
  } as unknown as KobbleStore;
  const catchUp = new MainCatchUp({
    project,
    store: () => store,
    mode,
    heard: (_exploration, line) => heard.push(line),
  });
  return { project, copy, catchUp, heard, started, made };
}

// The product's main moves on after the prototype's branch was cut.
function mainMovesOn(project: string, file: string, text: string) {
  writeFileSync(join(project, file), text);
  git(project, "add", ".");
  git(project, "commit", "--quiet", "-m", `Main: ${file}`);
  git(project, "push", "--quiet", "origin", "main");
}

function commitIn(folder: string, file: string, text: string) {
  writeFileSync(join(folder, file), text);
  git(folder, "add", ".");
  git(folder, "commit", "--quiet", "-m", `Prototype: ${file}`);
}

test("main that moved on is merged into the prototype's branch before it starts, its history kept", async () => {
  const { project, copy, catchUp, heard } = setting();
  const workspace = await versionWorkspace(project, copy);
  commitIn(copy.folder, "banner.txt", "Big green banner\n");
  const shown = git(copy.folder, "rev-parse", "HEAD").trim();
  mainMovesOn(project, "phone.ts", "web build\n");
  await catchUp.beforeStart("X-7", "a", workspace);
  assert.ok(existsSync(join(copy.folder, "phone.ts")));
  // A merge on top: what was shown is still in the history, unchanged.
  const parents = git(copy.folder, "rev-list", "--parents", "-n", "1", "HEAD");
  assert.equal(parents.trim().split(" ").length, 3);
  git(copy.folder, "merge-base", "--is-ancestor", shown, "HEAD");
  // Pushed like a version.
  assert.match(git(project, "branch", "-r"), /origin\/proto\/X-7-a/);
  assert.deepEqual(heard, []);
  // Nothing more to bring in: nothing happens.
  const head = git(copy.folder, "rev-parse", "HEAD");
  await catchUp.beforeStart("X-7", "a", workspace);
  assert.equal(git(copy.folder, "rev-parse", "HEAD"), head);
});

test("a clash is given up: it starts on its branch as it is, and Doodle hears so once", async () => {
  const { project, copy, catchUp, heard } = setting();
  const workspace = await versionWorkspace(project, copy);
  commitIn(copy.folder, "page.txt", "Prototype's page\n");
  const head = git(copy.folder, "rev-parse", "HEAD");
  mainMovesOn(project, "page.txt", "Main's page\n");
  await catchUp.beforeStart("X-7", "a", workspace);
  assert.equal(git(copy.folder, "rev-parse", "HEAD"), head);
  assert.equal(git(copy.folder, "status", "--porcelain"), "");
  assert.deepEqual(heard, [notBroughtIn("a", ["page.txt"])]);
  // The same main again: not tried, not said again.
  await catchUp.beforeStart("X-7", "a", workspace);
  assert.equal(heard.length, 1);
});

test("while Doodle builds it, main is left for the next start", async () => {
  const made: Made = { making: true, state: "running" };
  const { project, copy, catchUp, started } = setting(made);
  const workspace = await versionWorkspace(project, copy);
  mainMovesOn(project, "phone.ts", "web build\n");
  await catchUp.beforeStart("X-7", "a", workspace);
  assert.equal(existsSync(join(copy.folder, "phone.ts")), false);
  // Once it is free, the next start brings it in.
  made.making = false;
  await catchUp.beforeStart("X-7", "a", workspace);
  assert.ok(existsSync(join(copy.folder, "phone.ts")));
  assert.deepEqual(started, []);
});
