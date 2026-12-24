import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { cardCopyName } from "../src/extensions/factory/builder/card-copies.ts";
import type { JobsOptions } from "../src/extensions/factory/builder/jobs.ts";
import {
  readNote,
  reasonOf,
} from "../src/extensions/factory/builder/protocol.ts";
import { pretendClaude, project, settled, setUp } from "./builder-stage.ts";
import { cardFour } from "./card-four.ts";

// The disk fills while a card is built: its checks, its fix attempts and the
// check of main do not run on it. The card waits, keeps its work, and carries
// on once there is room; a check that failed on a full disk does not count.

const GB = 1024 ** 3;

// A disk that is full or not; tidying frees it when `tidyFrees`.
type Disk = { full: boolean; tidyFrees: boolean };

type Story = {
  // What fills the disk: Implement, or the first run of the checks (which
  // then fails).
  fills: "implement" | "checks" | "main";
  tidyFrees?: boolean;
  merge?: boolean;
};

async function building(story: Story) {
  const made = await project();
  const { kept } = cardFour();
  const disk: Disk = { full: false, tidyFrees: story.tidyFrees ?? false };
  const { claude, prompts } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "FOUR.md"), "x");
    if (story.fills === "implement") disk.full = true;
    return "Built.\nSTATUS: done";
  });
  let clock = 0;
  let checks = 0;
  const waits: number[] = [];
  const merged: number[] = [];
  const options: Partial<JobsOptions> = {
    now: () => new Date(clock),
    room: () => {
      if (disk.tidyFrees) disk.full = false;
      return Promise.resolve(disk.full ? 3 * GB : null);
    },
    full: () => disk.full,
    // Waiting inside a job: the owner frees the disk meanwhile.
    wait: (ms) => {
      waits.push(ms);
      disk.full = false;
      return Promise.resolve();
    },
    shell: (_, command) => {
      if (command === "npm ci")
        return Promise.resolve({ ok: true, output: "" });
      checks += 1;
      const fillsNow =
        (story.fills === "checks" && checks === 1) ||
        (story.fills === "main" && checks === 2);
      if (fillsNow) disk.full = true;
      return Promise.resolve({ ok: !fillsNow, output: "1 test failed" });
    },
    ...(story.merge ? { mergeOnGreen: () => true } : {}),
  };
  const staged = setUp(kept, claude, made.copy, [], 1, options, {
    now: () => new Date(clock),
  });
  if (story.merge)
    staged.prs.pullRequests.merge = async (number) => {
      merged.push(number);
      const copy = await made.copy(cardCopyName(4));
      return (await run("git", ["-C", copy.path, "rev-parse", "HEAD"])).trim();
    };
  const notes = () => kept.get(4)?.comments ?? [];
  return {
    ...staged,
    disk,
    waits,
    merged,
    checks: () => checks,
    stage: () => kept.get(4)?.stage,
    notes: () => notes().map((c) => readNote(c.body)),
    last: () => notes().at(-1)?.body ?? "",
    built: () => prompts.filter((p) => p.includes("building card #4")).length,
    fixed: () => prompts.filter((p) => p.includes("`fix-checks`")).length,
    build: async () => {
      staged.work.switch("build", true);
      await settled(staged.work);
    },
    later: async (minutes: number) => {
      clock += minutes * 60_000;
      await staged.work.refresh();
      await settled(staged.work);
    },
  };
}

test("the disk is full before the checks: they do not run, the card waits, and carries on once there is room", async () => {
  const card = await building({ fills: "implement" });
  await card.build();
  assert.equal(card.checks(), 0);
  assert.equal(card.stage(), "doing");
  assert.equal(reasonOf(card.last()), "disk-full");
  assert.match(card.last(), /needs 10\.0 GB to carry on/);

  // Still full ten minutes later: it waits on, and says so only once.
  await card.later(11);
  assert.equal(card.checks(), 0);
  assert.equal(card.notes().filter((note) => note === "paused").length, 1);

  card.disk.full = false;
  await card.later(11);
  assert.equal(card.stage(), "review");
  assert.equal(card.built(), 1, "what was built is kept, not built again");
});

test("checks that fail as the disk fills do not count: no fix agent, and they run again once there is room", async () => {
  const card = await building({ fills: "checks" });
  await card.build();
  assert.equal(card.stage(), "doing");
  assert.equal(reasonOf(card.last()), "disk-full");
  assert.equal(card.fixed(), 0);
  assert.equal(card.checks(), 1);

  card.disk.full = false;
  await card.later(11);
  assert.equal(card.stage(), "review");
  assert.equal(card.checks(), 2);
  assert.equal(card.fixed(), 0);
  assert.equal(card.built(), 1);
});

test("tidying makes the room: the failed checks run again at once, without a wait", async () => {
  const card = await building({ fills: "checks", tidyFrees: true });
  await card.build();
  assert.equal(card.stage(), "review");
  assert.equal(card.checks(), 2);
  assert.equal(card.fixed(), 0);
  assert.ok(!card.notes().includes("paused"));
});

test("a full disk before merging: the card waits, then merges without building again", async () => {
  const card = await building({ fills: "main", merge: true });
  // Full once the checks before the pull request passed.
  const find = card.prs.pullRequests.open;
  card.prs.pullRequests.open = async (options) => {
    card.disk.full = true;
    return await find(options);
  };
  await card.build();
  assert.deepEqual(card.merged, []);
  assert.equal(reasonOf(card.last()), "disk-full");

  card.prs.pullRequests.open = find;
  card.disk.full = false;
  await card.later(11);
  assert.equal(card.merged.length, 1);
  assert.equal(card.built(), 1);
});

test("main failing its checks on a full disk is checked again, not taken back out", async () => {
  const card = await building({ fills: "main", merge: true });
  await card.build();
  assert.equal(card.waits.length, 1);
  assert.equal(card.checks(), 3);
  assert.equal(card.stage(), "done");
  assert.equal(card.merged.length, 1, "nothing was taken back out");
  assert.equal(card.notes().at(-2), "waiting-room");
  assert.equal(card.notes().at(-1), "merged");
});
