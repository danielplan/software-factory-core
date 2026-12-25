import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { STUCK_LABEL, withPlan } from "../src/cards/cards.ts";
import { readRuns } from "../src/extensions/factory/builder/build-runs.ts";
import { readNote } from "../src/extensions/factory/builder/protocol.ts";
import {
  type Kept,
  pretendClaude,
  pretendPullRequests,
  project,
  settled,
  setUp,
  TRIED_AT_ONCE,
} from "./builder-stage.ts";
import { isBuild } from "./step-prompts.ts";

// How a card's run ends when it ends without a pull request: the builder
// found nothing to change, or a step threw. Either way the run is closed
// in build-runs.json and the card is not taken again at once (Coval's
// card #241 was taken about thirty times in twenty minutes).

const steps = (runs: string, card: number) =>
  readRuns(runs)
    .filter((one) => one.card === card)
    .map((one) => ({
      ended: one.ended,
      steps: one.steps.map((step) => `${step.step}:${step.outcome}`),
    }));

test("a card the builder finds done already goes to Done, with no pull request and one closed run", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      5,
      {
        title: "Upgrade to 0.1",
        stage: "todo",
        body: withPlan("Pin 0.1.", "Pin it."),
        comments: [],
      },
    ],
  ]);
  // The builder changes nothing: main has it already.
  const { claude } = pretendClaude(
    () => "Main is on 0.2 already, newer than the card asks.\nSTATUS: done",
  );
  const { work, prs, runs } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await settled(work);
  work.stop();

  const card = kept.get(5);
  assert.equal(card?.stage, "done");
  assert.equal(prs.made.length, 0);
  const last = card.comments.at(-1)?.body ?? "";
  assert.equal(readNote(last), "nothing-to-change");
  assert.match(last, /no pull request/);
  assert.match(last, /Main is on 0\.2 already/);
  const made = steps(runs, 5);
  assert.equal(made.length, 1);
  assert.notEqual(made[0]?.ended, null);
  assert.equal(made[0]?.steps.at(-1), "pull-request:passed");
});

test("a step that throws ends the run as failed and stops the card in Backlog, so it is not taken again and again", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      7,
      {
        title: "A greeting",
        stage: "todo",
        body: withPlan("Say hello.", "Add HELLO.md."),
        comments: [],
      },
    ],
  ]);
  const { claude } = pretendClaude((options) => {
    if (isBuild(options.prompt))
      writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    return "Done.\nSTATUS: done";
  });
  // The code host refuses the pull request.
  const { pullRequests } = pretendPullRequests();
  const { work, runs } = setUp(kept, claude, copy, [], 1, {
    ...TRIED_AT_ONCE,
    codeHost: {
      ...pullRequests,
      open: () => Promise.reject(new Error("the code host said no")),
    },
  });
  work.switch("build", true);
  await settled(work);
  work.stop();

  const card = kept.get(7);
  assert.equal(card?.stage, "backlog");
  assert.ok(card.labels?.includes(STUCK_LABEL));
  const last = card.comments.at(-1)?.body ?? "";
  assert.equal(readNote(last), "failed");
  assert.match(last, /the code host said no/);
  const made = steps(runs, 7);
  // Tried, tried twice more, and only then stuck.
  assert.equal(made.length, 3);
  assert.notEqual(made.at(-1)?.ended, null);
  assert.equal(made.at(-1)?.steps.at(-1), "pull-request:failed");
});

test("a built card's run ends the moment its pull request is open, with the card in Review", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      6,
      {
        title: "A greeting",
        stage: "todo",
        body: withPlan("Say hello.", "Add HELLO.md."),
        comments: [],
      },
    ],
  ]);
  const { claude } = pretendClaude((options) => {
    if (isBuild(options.prompt))
      writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    return "Done.\nSTATUS: done";
  });
  // Every look at the clock is a second later, so a wait between the last
  // step and the end of the run shows as more than one tick.
  let seconds = 0;
  const { work, runs, prs } = setUp(kept, claude, copy, [], 1, {
    now: () => new Date(1_000 * seconds++),
  });
  work.switch("build", true);
  await settled(work);
  work.stop();

  assert.equal(kept.get(6)?.stage, "review");
  assert.equal(prs.made.length, 1);
  const [made] = readRuns(runs).filter((one) => one.card === 6);
  const last = made?.steps.at(-1);
  assert.equal(last?.step, "proven");
  assert.equal(last.outcome, "passed");
  assert.ok(made?.ended);
  assert.ok(last.ended);
  assert.ok(
    Date.parse(made.ended) - Date.parse(last.ended) <= 1_000,
    `the run ended ${made.ended}, the last step ${last.ended}`,
  );
});

test("an earlier Kobble's upgrade card, for a release main already has, is answered done without a conversation", async () => {
  const { copy, source } = await project();
  // Main pins Kobble 0.15.9; the card asks for 0.15.0.
  writeFileSync(
    join(source, "package.json"),
    JSON.stringify({
      name: "co",
      optionalDependencies: {
        "software-factory":
          "github:danielplan/software-factory-core#release-0.15.9",
      },
    }),
  );
  await run("git", ["-C", source, "add", "."]);
  await run("git", ["-C", source, "commit", "--quiet", "-m", "Pin 0.15.9"]);
  await run("git", ["-C", source, "push", "--quiet", "origin", "main"]);
  const kept = new Map<number, Kept>([
    [
      9,
      {
        title: "Upgrade Kobble to 0.15.0",
        stage: "todo",
        body: "Kobble 0.15.0 is out.",
        comments: [],
      },
    ],
    [
      10,
      {
        title: "Upgrade Kobble to 0.16.0",
        stage: "backlog",
        body: "Not yet.",
        comments: [],
      },
    ],
  ]);
  const { claude, prompts } = pretendClaude(() => "Done.\nSTATUS: done");
  const { work, prs, runs } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await settled(work);
  work.stop();

  const card = kept.get(9);
  assert.equal(card?.stage, "done");
  assert.equal(prompts.length, 0);
  assert.equal(prs.made.length, 0);
  const last = card.comments.at(-1)?.body ?? "";
  assert.equal(readNote(last), "nothing-to-change");
  assert.match(
    last,
    /main already pins Kobble 0\.15\.9, newer than the 0\.15\.0/,
  );
  const made = steps(runs, 9);
  assert.equal(made.length, 1);
  assert.notEqual(made[0]?.ended, null);
  assert.deepEqual(made[0]?.steps, ["take:passed", "sync:passed"]);
  // A card for a newer release than main has is left as it is.
  assert.equal(kept.get(10)?.stage, "backlog");
});

// Implement's first look: the card's problem no longer happens on the
// newest main, so nothing is built and no later step runs (#397).
test("a card whose problem no longer happens ends at Implement: Done, no pull request, no later step", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      6,
      {
        title: "The list jumps",
        stage: "todo",
        body: withPlan("The list jumps on save.", "Keep it still."),
        comments: [],
      },
    ],
  ]);
  const { claude, prompts } = pretendClaude(
    () =>
      "Saved twice in the running product: the list stays still, fixed by #12.\nSTATUS: already-done",
  );
  const { work, prs, runs } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await settled(work);
  work.stop();

  const card = kept.get(6);
  assert.equal(card?.stage, "done");
  assert.equal(prs.made.length, 0);
  assert.equal(prompts.length, 1);
  assert.match(prompts[0] ?? "", /`nothing to do`/);
  const last = card.comments.at(-1)?.body ?? "";
  assert.equal(readNote(last), "nothing-to-change");
  assert.match(last, /the list stays still/);
  assert.match(last, /nothing to build/);
  assert.equal(steps(runs, 6)[0]?.steps.at(-1), "implement:passed");
});
