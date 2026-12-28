import assert from "node:assert/strict";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { readRuns } from "../src/extensions/factory/builder/build-runs.ts";
import { settled } from "./builder-stage.ts";
import {
  inReview,
  lastOf,
  mainTree,
  type StageOptions,
} from "./merge-job-stage.ts";
import { mainMoves, onMain } from "./merge-stage.ts";

// Cards that wait to be merged go together: one run of all tests on the
// newest main with each card in it, and main only ever holds code that was
// tested.

// Card 2 is merging on its own (held at its tests) when 3, 4 and 5 are asked.
async function waiting(options: StageOptions = {}) {
  const stage = await inReview({ cards: [2, 3, 4, 5], places: 4, ...options });
  // Main moved, so card 2 is tested again, and holds the line.
  await mainMoves(stage.folder);
  const held = stage.gates.close("tests");
  stage.work.merges.add(2, true);
  await held;
  for (const number of [3, 4, 5]) stage.work.merges.add(number, true);
  return stage;
}

const stepsOf = (stage: Awaited<ReturnType<typeof waiting>>, card: number) =>
  readRuns(stage.runs)
    .filter((one) => one.card === card && one.merge)
    .flatMap((one) => one.steps);

async function through(stage: Awaited<ReturnType<typeof waiting>>) {
  stage.gates.open("tests");
  await settled(stage.work);
}

const stages = (stage: Awaited<ReturnType<typeof waiting>>) =>
  [2, 3, 4, 5].map((n) => stage.kept.get(n)?.stage);

const has = (folder: string, n: number) =>
  onMain(folder, `app/HELLO-${String(n)}.md`);

test("three waiting cards: one run of all tests, all on main", async () => {
  const stage = await waiting();
  assert.equal(stage.work.merges.of(3)?.phase, "waiting");
  await through(stage);

  assert.deepEqual(stages(stage), ["done", "done", "done", "done"]);
  assert.equal(stage.trees.length, 2, "card 2, then the three together");
  assert.equal(await mainTree(stage.folder), stage.trees[1]);
  for (const n of [3, 4, 5]) {
    assert.ok(await has(stage.folder, n));
    assert.match(lastOf(stage.kept.get(n)), /Tested together with #/);
  }
  // Each card's history says who it shared the run with, nothing left running.
  assert.deepEqual(
    stepsOf(stage, 4).map((one) => [one.step, one.outcome, one.note]),
    [
      ["checks", "passed", "Tested together with #3 and #5."],
      ["merge", "passed", null],
    ],
  );
});

test("a group is shown on each card, with the others", async () => {
  const stage = await waiting();
  const second = stage.gates.close("tests");
  stage.gates.open("tests");
  await second;
  assert.deepEqual(stage.work.merges.of(4), {
    phase: "tests",
    resolve: false,
    with: [3, 5],
  });
  stage.gates.open("tests");
  await settled(stage.work);
});

test("one of three red: the others are merged alone, it is not", async () => {
  const stage = await waiting({
    redIn: (cwd) => existsSync(join(cwd, "HELLO-4.md")),
  });
  await through(stage);

  assert.equal(stage.kept.get(3)?.stage, "done");
  assert.equal(stage.kept.get(5)?.stage, "done");
  assert.equal(stage.kept.get(4)?.stage, "review", lastOf(stage.kept.get(4)));
  assert.ok(!(await has(stage.folder, 4)));
  assert.ok(await has(stage.folder, 5));
  const merged = await mainTree(stage.folder);
  assert.ok(stage.trees.includes(merged), "main holds tested code");
});

// Another commit on a card's pushed branch.
async function onBranch(folder: string, n: number, file: string) {
  const clone = mkdtempSync(join(tmpdir(), "branch-"));
  const branch = `factory/issue-${String(n)}`;
  const origin = join(folder, "origin.git");
  await run("git", ["clone", "--quiet", "--branch", branch, origin, clone]);
  writeFileSync(join(clone, file), `Card ${String(n)}`);
  const git = (...args: string[]) => run("git", ["-C", clone, ...args]);
  await git("add", file);
  await git("commit", "--quiet", "-m", "More");
  await git("push", "--quiet", "origin", branch);
}

test("two that clash with each other: the later one is settled in the next round", async () => {
  const stage = await waiting();
  // Card 3 writes what card 4 writes too.
  await onBranch(stage.folder, 3, "app/HELLO-4.md");
  await through(stage);

  assert.deepEqual(stages(stage), ["done", "done", "done", "done"]);
  assert.ok(stage.prompts.some((prompt) => /clash/.test(prompt)));
  const merged = await mainTree(stage.folder);
  assert.ok(stage.trees.includes(merged), "main holds tested code");
});

test("one that clashes with main lets the others go first, then is settled", async () => {
  const stage = await waiting();
  await mainMoves(stage.folder, "app/HELLO-3.md", "Main's own");
  await through(stage);

  assert.deepEqual(stages(stage), ["done", "done", "done", "done"]);
  // Card 2, twice as main moved, the two that fit, then card 3.
  assert.equal(stage.trees.length, 4);
  assert.match(lastOf(stage.kept.get(4)), /Tested together with #5/);
  assert.doesNotMatch(lastOf(stage.kept.get(3)), /Tested together/);
});

test("Stop on one in the middle: the others start again without it", async () => {
  const stage = await waiting();
  const second = stage.gates.close("tests");
  stage.gates.open("tests");
  await second;
  stage.work.merges.stop(4, "The test is done");
  stage.gates.open("tests");
  await settled(stage.work);

  assert.equal(stage.kept.get(4)?.stage, "review");
  assert.match(lastOf(stage.kept.get(4)), /Stopped, as you asked/);
  assert.ok(!(await has(stage.folder, 4)));
  assert.equal(stage.kept.get(3)?.stage, "done");
  assert.equal(stage.kept.get(5)?.stage, "done");
  assert.equal(stepsOf(stage, 4)[0]?.reason, "owner-paused");
  for (const n of [3, 4, 5])
    assert.ok(stepsOf(stage, n).every((one) => one.outcome !== "now"));
});

test("a restart during the group's tests: the same group goes on", async () => {
  const stage = await waiting();
  const second = stage.gates.close("tests");
  stage.gates.open("tests");
  await second;
  const restarted = stage.restart();
  await settled(restarted);

  assert.deepEqual(stages(stage), ["done", "done", "done", "done"]);
  assert.equal(await mainTree(stage.folder), stage.trees.at(-1));
  stage.gates.open("tests");
});

test("main moved by another computer while they were tested: again from the newest", async () => {
  let folder = "";
  const stage = await waiting({
    during: async (n) => {
      if (n === 2) await mainMoves(folder);
    },
  });
  folder = stage.folder;
  await through(stage);

  assert.deepEqual(stages(stage), ["done", "done", "done", "done"]);
  assert.equal(stage.trees.length, 3);
  assert.equal(await mainTree(stage.folder), stage.trees[2]);
});

test("cards with no working copy on this computer are still tested together", async () => {
  const stage = await waiting();
  const git = (...args: string[]) =>
    run("git", ["-C", join(stage.folder, "project"), ...args]);
  const listed = await git("worktree", "list", "--porcelain");
  for (const line of listed.split("\n")) {
    const path = /^worktree (.*card-[345])$/.exec(line)?.[1];
    if (path) await git("worktree", "remove", "--force", path);
  }
  await through(stage);

  assert.deepEqual(stages(stage), ["done", "done", "done", "done"]);
  assert.equal(stage.trees.length, 2);
});
