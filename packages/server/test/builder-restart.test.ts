import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { withPlan } from "../src/cards/cards.ts";
import {
  BuildRun,
  readRuns,
} from "../src/extensions/factory/builder/build-runs.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { isBuild, isTry } from "./step-prompts.ts";

// A job the factory closed on (a restart) is walked again by the next job;
// what passed then and was not built on since is not done twice.

test("after a restart, a feature check that passed is not run again when nothing was built since", async () => {
  assert.equal(await checksAfterRestart(false), 0);
  // Implement built something in this job: the check runs again.
  assert.equal(await checksAfterRestart(true), 1);
});

// How many feature checks a job runs on a card whose last job the factory
// closed on after its check passed; Implement builds in it or not.
async function checksAfterRestart(builds: boolean): Promise<number> {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      2,
      {
        title: "A greeting",
        stage: "todo",
        body: withPlan("Say hello.", "Add HELLO.md."),
        comments: [],
      },
    ],
  ]);
  const { claude, prompts } = pretendClaude((options) => {
    if (isBuild(options.prompt) && builds)
      writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    return "Done.\nSTATUS: done";
  });
  const { work, runs } = setUp(kept, claude, copy, [true]);
  const cut = new BuildRun(runs, 2, () => new Date(0));
  for (const step of [
    "take",
    "sync",
    "implement",
    "refactor",
    "check-feature",
  ]) {
    cut.begin(step);
    cut.end("passed", null);
  }
  work.switch("build", true);
  await settled(work);
  const last = readRuns(runs)
    .filter((one) => one.card === 2)
    .at(-1);
  assert.ok(last?.steps.some((one) => one.step === "check-feature"));
  return prompts.filter((p) => isTry(p)).length;
}
