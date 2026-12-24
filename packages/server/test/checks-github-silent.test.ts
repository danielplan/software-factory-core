import assert from "node:assert/strict";
import { chmodSync, existsSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { withPlan } from "../src/cards/cards.ts";
import { cardCopyName } from "../src/extensions/factory/builder/card-copies.ts";
import { TRYING_AGAIN } from "../src/extensions/factory/builder/code-host-calls.ts";
import type { JobsOptions } from "../src/extensions/factory/builder/jobs.ts";
import { readNote } from "../src/extensions/factory/builder/protocol.ts";
import { Slow } from "../src/refused.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";

// GitHub not answering for a moment while the card's work is checked and
// pushed: asked again, the card goes on. Only a GitHub that stays silent
// pauses the card, which carries on by itself ten minutes later.

const CHECKS = "Run the checks";
const SILENT = "fatal: unable to access GitHub: Could not resolve host";

// What misses its answer during the checks, so many times.
type Misses = { copy?: number; base?: number; claim?: number };

async function checksWith(misses: Misses) {
  const made = await project();
  const kept = new Map<number, Kept>([
    [
      4,
      {
        title: "Four",
        stage: "todo",
        body: withPlan("Four.", "Add FOUR.md."),
        comments: [],
      },
    ],
  ]);
  const { claude } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "FOUR.md"), "x");
    return "Built.\nSTATUS: done";
  });
  let clock = 0;
  const activity: string[] = [];
  const missed = (what: keyof Misses) => {
    const left = misses[what] ?? 0;
    if (left === 0 || staged.jobs.status.localOf(4)?.step !== CHECKS) return;
    misses[what] = left - 1;
    throw what === "claim"
      ? new Error(`${SILENT}: github.com`)
      : new Slow("GitHub didn't answer within 60 seconds");
  };
  const options: Partial<JobsOptions> = {
    wait: () => Promise.resolve(),
    now: () => new Date(clock),
    copies: {
      build: async (number) => {
        missed("copy");
        return await made.copy(cardCopyName(number));
      },
    },
    owning: {
      take: () => Promise.resolve(null),
      takenBy: async () => {
        missed("claim");
        return null;
      },
      save: () => Promise.resolve(),
    },
  };
  const staged = setUp(kept, claude, made.copy, [], 1, options, {
    now: () => new Date(clock),
    onActivity: (view) => activity.push(...view.steps),
  });
  const base = staged.prs.pullRequests.baseBranch;
  staged.prs.pullRequests.baseBranch = async () => {
    missed("base");
    return await base();
  };
  return {
    ...staged,
    ...made,
    kept,
    activity,
    build: async () => {
      staged.work.switch("build", true);
      await settled(staged.work);
    },
    later: async (minutes: number) => {
      clock += minutes * 60_000;
      await staged.work.refresh();
      await settled(staged.work);
    },
    notes: () => (kept.get(4)?.comments ?? []).map((c) => readNote(c.body)),
  };
}

// The repository on GitHub answers a push of a card's branch with an error
// page while `marker` is there; once only, when the hook takes it away.
function refusePushes(folder: string, once: boolean): string {
  const marker = join(folder, "github-is-down");
  writeFileSync(marker, "");
  const hook = join(folder, "origin.git", "hooks", "pre-receive");
  writeFileSync(
    hook,
    [
      "#!/bin/sh",
      `grep -q refs/heads/factory/ || exit 0`,
      `[ -e '${marker}' ] || exit 0`,
      once ? `rm '${marker}'` : ":",
      "echo 'Internal Server Error' >&2",
      "exit 1",
      "",
    ].join("\n"),
  );
  chmodSync(hook, 0o755);
  return marker;
}

test("one answer GitHub misses during the checks: asked again, the card goes on without a pause", async () => {
  for (const what of ["copy", "base", "claim"] as const) {
    const card = await checksWith({ [what]: 1 });
    await card.build();
    assert.equal(card.kept.get(4)?.stage, "review", what);
    assert.ok(!card.notes().includes("paused"), what);
  }
});

test("a push GitHub does not answer is tried again, and the card goes on without a pause", async () => {
  const card = await checksWith({});
  const marker = refusePushes(card.folder, true);
  await card.build();
  assert.ok(!existsSync(marker), "the push was tried");
  assert.equal(card.kept.get(4)?.stage, "review");
  assert.ok(!card.notes().includes("paused"));
});

test("GitHub silent through every try: the card pauses, and ten minutes later carries on by itself", async () => {
  const card = await checksWith({});
  const marker = refusePushes(card.folder, false);
  await card.build();
  assert.equal(card.kept.get(4)?.stage, "doing");
  assert.equal(card.notes().at(-1), "paused");
  assert.equal(card.prs.made.length, 0);

  rmSync(marker);
  await card.later(5);
  assert.equal(card.kept.get(4)?.stage, "doing", "still waiting");
  await card.later(6);
  assert.equal(card.kept.get(4)?.stage, "review");
  assert.equal(card.prs.made.length, 1);
});

test("asking again is said while the card is worked on", async () => {
  const card = await checksWith({ base: 2 });
  await card.build();
  assert.equal(card.kept.get(4)?.stage, "review");
  assert.ok(card.activity.includes(TRYING_AGAIN));
});
