import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  ENOUGH_ROOM_BYTES,
  freeOn,
  gigabytes,
  roomProblem,
  shortOfRoom,
} from "../src/disk-room.ts";
import { homeOf } from "../src/prototypes/copies.ts";
import { versionWorkspace } from "../src/prototypes/workspace.ts";
import { inGit } from "./git-project.ts";

const GB = 1024 ** 3;

test("with room, nothing is tidied", async () => {
  let tidied = 0;
  const short = await shortOfRoom({
    folder: tmpdir(),
    free: () => 50 * GB,
    tidy: () => {
      tidied += 1;
      return Promise.resolve();
    },
  });
  assert.equal(short, null);
  assert.equal(tidied, 0);
});

test("with too little room it tidies first, and goes on when that gave room", async () => {
  let free = 3 * GB;
  const short = await shortOfRoom({
    folder: tmpdir(),
    free: () => free,
    tidy: () => {
      free = 40 * GB;
      return Promise.resolve();
    },
  });
  assert.equal(short, null);
});

test("with too little room after tidying it says how much is free", async () => {
  let tidied = 0;
  const short = await shortOfRoom({
    folder: tmpdir(),
    free: () => 2.9 * GB,
    tidy: () => {
      tidied += 1;
      return Promise.resolve();
    },
  });
  assert.equal(short, 2.9 * GB);
  assert.equal(tidied, 1);
  assert.match(roomProblem(2.9 * GB), /2\.9 GB is free/);
  assert.match(roomProblem(2.9 * GB), /needs 10\.0 GB/);
});

test("a tidy that fails does not stop the look", async () => {
  const short = await shortOfRoom({
    folder: tmpdir(),
    free: () => 1 * GB,
    tidy: () => Promise.reject(new Error("no")),
  });
  assert.equal(short, 1 * GB);
});

test("the free space of a folder that is not made yet is the disk's", () => {
  const folder = join(tmpdir(), "not", "made", "yet");
  const given = process.env.KOBBLE_FREE_BYTES;
  assert.equal(freeOn(folder)(), Number(given));
  delete process.env.KOBBLE_FREE_BYTES;
  try {
    const free = freeOn(folder)();
    assert.ok(Number.isFinite(free));
    assert.ok(free > 0);
  } finally {
    process.env.KOBBLE_FREE_BYTES = given;
  }
  assert.equal(gigabytes(ENOUGH_ROOM_BYTES), "10.0 GB");
});

function shop() {
  const project = join(mkdtempSync(join(tmpdir(), "room-")), "shop");
  mkdirSync(project);
  writeFileSync(join(project, "README.md"), "Shop\n");
  inGit(project);
  return project;
}

const copyAt = (project: string) => ({
  name: "card #7",
  folder: join(homeOf(project), "issue-7"),
  branch: "factory/issue-7",
  env: {},
});

test("a prototype's copy is not made when the disk is short, and says why", async () => {
  const project = shop();
  const copy = copyAt(project);
  await assert.rejects(
    versionWorkspace(project, copy, () => 2.9 * GB),
    /The copy of card #7 could not be made: there is not enough room on the disk: 2\.9 GB is free/,
  );
  assert.equal(existsSync(copy.folder), false);
});

test("a prototype's copy is made when there is room", async () => {
  const project = shop();
  const copy = copyAt(project);
  await versionWorkspace(project, copy, () => 50 * GB);
  assert.ok(existsSync(join(copy.folder, "README.md")));
});
