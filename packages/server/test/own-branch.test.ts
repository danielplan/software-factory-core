import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { Board } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import {
  freeBranch,
  withOwnBranch,
} from "../src/extensions/explorations/own-branch.ts";

function project(): string {
  const folder = mkdtempSync(join(tmpdir(), "own-branch-"));
  writeFileSync(join(folder, "a.txt"), "a");
  for (const args of [
    ["init", "-q", "-b", "main"],
    ["add", "-A"],
    ["-c", "user.name=T", "-c", "user.email=t@t", "commit", "-qm", "a"],
  ])
    spawnSync(GIT, args, { cwd: folder });
  return folder;
}

const git = (folder: string, ...args: string[]) =>
  spawnSync(GIT, args, { cwd: folder });

test("a new prototype never takes a branch an earlier exploration of the same number left, here or on origin", () => {
  const folder = project();
  assert.equal(freeBranch(folder, "proto/X-1-a"), "proto/X-1-a");
  git(folder, "branch", "proto/X-1-a");
  git(folder, "update-ref", "refs/remotes/origin/proto/X-1-a-2", "HEAD");
  assert.equal(freeBranch(folder, "proto/X-1-a"), "proto/X-1-a-3");
});

test("the free name is kept on the board's prototype", () => {
  const folder = project();
  git(folder, "branch", "proto/X-1-a");
  const board = {
    things: [
      {
        id: "prototype-a",
        kind: "prototype",
        agreed: false,
        place: null,
        by: "kobold",
        key: "A",
        name: "One",
        difference: "",
        branch: "proto/X-1-a",
        tests: [],
      },
    ],
    links: [],
  } as unknown as Board;
  const own = withOwnBranch(folder, board, "A").things[0];
  assert.ok(own?.kind === "prototype");
  assert.equal(own.branch, "proto/X-1-a-2");
  assert.equal(withOwnBranch(folder, board, "B"), board);
});
