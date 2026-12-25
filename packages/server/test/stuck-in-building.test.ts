import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { STUCK_LABEL, withPlan } from "../src/cards/cards.ts";
import { stuckOf } from "../src/extensions/factory/builder/decide.ts";
import {
  markComment,
  type Note,
} from "../src/extensions/factory/builder/protocol.ts";
import {
  type Kept,
  now,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { isBuild } from "./step-prompts.ts";

// A stuck card is in the Stuck box whichever column it is in: the board may
// keep it in Building (a move that failed, or a person's own move). One
// that is being built is not listed.

const noted = (note: Note) => ({
  author: "me",
  body: markComment("The build stopped: x", note),
  at: now(),
  where: "card" as const,
});

test("stuck in Building or Review is listed; started, handed back or closed is not", () => {
  const listed = (
    stage: "doing" | "review" | "todo" | "done",
    note: Note,
    closed = false,
  ) => stuckOf({ stage, closed, stuck: true, thread: [noted(note)] }) !== null;
  assert.equal(listed("doing", "failed"), true);
  assert.equal(listed("doing", "question"), true);
  assert.equal(listed("review", "blocked"), true);
  assert.equal(listed("doing", "started"), false);
  assert.equal(listed("review", "review-ready"), false);
  assert.equal(listed("todo", "failed"), false);
  assert.equal(listed("done", "failed"), false);
  assert.equal(listed("doing", "failed", true), false);
});

test("a stuck card in Building is in the Stuck box, and an answer starts it again", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      2,
      {
        title: "A greeting",
        stage: "doing",
        body: withPlan("Say hello.", "Add HELLO.md."),
        comments: [noted("failed")],
        labels: [STUCK_LABEL],
      },
    ],
  ]);
  const listedWhileBuilding: number[] = [];
  const { claude, prompts } = pretendClaude((options) => {
    if (isBuild(options.prompt)) {
      listedWhileBuilding.push(work.view().stuck?.length ?? 0);
      writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    }
    return "Done.\nSTATUS: done";
  });
  const { work } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await settled(work);
  assert.deepEqual(
    work.view().stuck?.map((one) => one.number),
    [2],
  );
  assert.equal(prompts.length, 0);

  await work.answer(2, "Carry on.");
  await settled(work);
  work.stop();
  assert.deepEqual(listedWhileBuilding, [0]);
  assert.equal(kept.get(2)?.stage, "review");
});
