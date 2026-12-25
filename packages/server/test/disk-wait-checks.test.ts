import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import type { JobsOptions } from "../src/extensions/factory/builder/jobs.ts";
import {
  readNote,
  reasonOf,
} from "../src/extensions/factory/builder/protocol.ts";
import { pretendClaude, project, settled, setUp } from "./builder-stage.ts";
import { cardFour } from "./card-four.ts";
import {
  aCard,
  checksThat,
  mainMoves,
  merging,
  writesHello,
} from "./merge-stage.ts";
import { isBuild, isCard } from "./step-prompts.ts";

// The disk fills while a card is built: its checks and its fix attempts do not
// run on it, nor the checks again before a merge. The card waits, keeps its work, and carries
// on once there is room; a check that failed on a full disk does not count.

const GB = 1024 ** 3;

// A disk that is full or not; tidying frees it when `tidyFrees`.
type Disk = { full: boolean; tidyFrees: boolean };

type Story = {
  // What fills the disk: Implement, or the first run of the checks (which
  // then fails).
  fills: "implement" | "checks";
  tidyFrees?: boolean;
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
  const options: Partial<JobsOptions> = {
    now: () => new Date(clock),
    room: () => {
      if (disk.tidyFrees) disk.full = false;
      return Promise.resolve(disk.full ? 3 * GB : null);
    },
    full: () => disk.full,
    shell: (_, command) => {
      if (command === "npm ci")
        return Promise.resolve({ ok: true, output: "" });
      checks += 1;
      const fillsNow = story.fills === "checks" && checks === 1;
      if (fillsNow) disk.full = true;
      return Promise.resolve({ ok: !fillsNow, output: "1 test failed" });
    },
  };
  const staged = setUp(kept, claude, made.copy, [], 1, options, {
    now: () => new Date(clock),
  });
  const notes = () => kept.get(4)?.comments ?? [];
  return {
    ...staged,
    disk,
    checks: () => checks,
    stage: () => kept.get(4)?.stage,
    notes: () => notes().map((c) => readNote(c.body)),
    last: () => notes().at(-1)?.body ?? "",
    built: () => prompts.filter((p) => isBuild(p) && isCard(p, 4)).length,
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

test("main moved before the merge on a full disk: the card waits to check it again, then merges", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const { claude } = writesHello();
  const host = merging(folder);
  const disk = { full: false };
  let checks = 0;
  let clock = 0;
  // Another card is merged, and the disk fills, as the pull request opens.
  const open = host.codeHost.open;
  host.codeHost.open = async (options) => {
    await mainMoves(folder);
    disk.full = true;
    return await open(options);
  };
  const { work } = setUp(
    kept,
    claude,
    copy,
    [],
    1,
    {
      codeHost: host.codeHost,
      mergeOnGreen: () => true,
      now: () => new Date(clock),
      room: () => Promise.resolve(disk.full ? 3 * GB : null),
      full: () => disk.full,
      shell: checksThat(async (run) => {
        checks = run;
      }),
    },
    { now: () => new Date(clock) },
  );
  work.switch("build", true);
  await settled(work);
  assert.equal(checks, 1);
  assert.equal(reasonOf(kept.get(2)?.comments.at(-1)?.body ?? ""), "disk-full");

  disk.full = false;
  clock += 11 * 60_000;
  await work.refresh();
  await settled(work);
  assert.equal(checks, 2);
  assert.equal(kept.get(2)?.stage, "done");
});
