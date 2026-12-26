import assert from "node:assert/strict";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { readRuns } from "../src/extensions/factory/builder/build-runs.ts";
import { pretendClaude, project, settled, setUp } from "./builder-stage.ts";
import { lastOf } from "./merge-job-stage.ts";
import { aCard, merging, onMain } from "./merge-stage.ts";
import { isBuild, isTry } from "./step-prompts.ts";

// What Try it fixed is tested once: in the merge line for a card that merges
// by itself, before Review for one that waits there.

async function built({ fixes = true, auto = true } = {}) {
  const { copy, folder } = await project();
  const kept = aCard(2);
  const { claude } = pretendClaude((options) => {
    if (isBuild(options.prompt))
      writeFileSync(join(options.cwd, "app", "HELLO-2.md"), "Hello");
    if (isTry(options.prompt) && fixes)
      writeFileSync(join(options.cwd, "app", "FIX.md"), "A word fixed");
    return "Done.\nSTATUS: done";
  });
  // Whether the fix was there each time all tests ran.
  const tested: boolean[] = [];
  const stage = setUp(kept, claude, copy, [], 1, {
    codeHost: merging(folder).codeHost,
    mergeOnGreen: () => auto,
    shell: (cwd, command) => {
      if (command === "npm test") tested.push(existsSync(join(cwd, "FIX.md")));
      return Promise.resolve({ ok: true, output: "" });
    },
  });
  stage.work.switch("build", true);
  await settled(stage.work);
  const steps = readRuns(stage.runs).flatMap((one) => one.steps);
  return { card: kept.get(2), folder, tested, steps };
}

const failedSteps = (steps: { step: string; outcome: string }[]) =>
  steps.filter((one) => one.outcome === "failed").map((one) => one.step);

test("a fix by Try it on a card that merges by itself is tested once, in the merge line", async () => {
  const { card, folder, tested, steps } = await built();
  assert.equal(card?.stage, "done", lastOf(card));
  // Before Try it, then once on the code that was merged.
  assert.deepEqual(tested, [false, true]);
  assert.ok(await onMain(folder, "app/FIX.md"));
  assert.deepEqual(failedSteps(steps), []);
  assert.doesNotMatch(
    card.comments.map((one) => one.body).join("\n"),
    /not every check/i,
  );
});

test("a fix by Try it on a card that waits in Review is tested before it", async () => {
  const { card, tested, steps } = await built({ auto: false });
  assert.equal(card?.stage, "review", lastOf(card));
  assert.deepEqual(tested, [false, true]);
  assert.match(lastOf(card), /every check passes/);
  assert.deepEqual(failedSteps(steps), []);
});

test("Try it changing nothing runs no further tests", async () => {
  const { card, tested } = await built({ fixes: false });
  assert.equal(card?.stage, "done", lastOf(card));
  assert.deepEqual(tested, [false]);
});
