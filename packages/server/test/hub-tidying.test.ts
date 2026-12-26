import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import {
  addProject,
  kobbleHome,
  run,
  setStopped,
} from "@software-factory/core";

import { notedFolders } from "../src/known-folders.ts";
import { homeOf } from "../src/prototypes/copies.ts";
import { aHome, aProject, hub } from "./hub-helpers.ts";
import { waitTime } from "./waiting.ts";

// The hub tidies a project that is stopped (its factory closed) when it
// starts, and a project whose factory runs notes its folder for the hub.

const git = (...args: string[]) => run("git", args);
const LATER = Date.now() + 30 * 24 * 3_600_000;

test("the hub, as it starts, takes away the unused copy of a stopped project and leaves the running project's to its factory", async () => {
  const home = aHome();
  const stopped = aProject("stopped", []);
  const running = aProject("running", []);
  const first = addProject(home, stopped);
  addProject(home, running);
  setStopped(home, first.id, true);
  const copies: string[] = [];
  for (const folder of [stopped, running]) {
    await git("-C", folder, "init", "--quiet", "-b", "main");
    await git("-C", folder, "add", ".");
    await git(
      "-C",
      folder,
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@t",
      "commit",
      "-qm",
      "x",
    );
    const copy = join(homeOf(folder), "issue-1");
    mkdirSync(homeOf(folder), { recursive: true });
    await git("-C", folder, "worktree", "add", "--quiet", "-b", "x1", copy);
    copies.push(copy);
  }
  const started = await hub({
    home,
    tidying: {
      now: () => LATER,
      say: () => undefined,
      free: () => 100 * 1024 ** 3,
    },
  });
  try {
    // The first look runs in the background, as the hub starts.
    for (const inTime = waitTime(); inTime() && existsSync(copies[0] ?? "");)
      await new Promise((done) => setTimeout(done, 50));
    assert.equal(existsSync(copies[0] ?? ""), false);
    assert.equal(existsSync(copies[1] ?? ""), true);
    // The running project's factory noted its folder, for later.
    assert.ok(notedFolders(kobbleHome()).includes(running));
  } finally {
    await started.stop();
  }
});
