import assert from "node:assert/strict";
import { test } from "node:test";

import { Refused } from "../src/refused.ts";
import { settled } from "./builder-stage.ts";
import {
  inReview,
  lastOf,
  mainTree,
  notesOf,
  type Point,
  type StageOptions,
} from "./merge-job-stage.ts";
import { mainMoves, onMain } from "./merge-stage.ts";

// A merge stops until the merge itself, carries on after a restart, and is
// left alone by another computer.

// A card whose merge has a clash, a red first test run, and so every step.
async function everyStep(options: StageOptions = {}) {
  const stage = await inReview({ red: (n) => n === 1, ...options });
  await mainMoves(stage.folder, "app/HELLO-2.md", "Hi");
  return stage;
}

for (const point of ["settle", "tests", "fix"] as const) {
  test(`Stop while the job is at "${point}": nothing merged, the card stays in Review`, async () => {
    const stage = await everyStep();
    const before = await mainTree(stage.folder);
    const reached = stage.gates.close(point);
    stage.work.merges.add(2, true);
    await reached;
    stage.work.merges.stop(2);
    stage.gates.open(point);
    await settled(stage.work);

    assert.equal(stage.kept.get(2)?.stage, "review");
    assert.equal(notesOf(stage.kept.get(2)).at(-1), "held");
    assert.match(lastOf(stage.kept.get(2)), /Stopped, as you asked/);
    assert.equal(await mainTree(stage.folder), before);
    assert.equal(stage.work.merges.of(2), null);
  });
}

test("Stop while merging is refused; a waiting merge is taken out of line", async () => {
  const stage = await inReview({ cards: [2, 3], places: 2 });
  const reached = stage.gates.close("merge");
  stage.work.merges.add(2, true);
  stage.work.merges.add(3, true);
  await reached;
  assert.equal(stage.work.merges.of(2)?.phase, "merging");
  assert.throws(() => {
    stage.work.merges.stop(2);
  }, Refused);
  stage.work.merges.stop(3);
  stage.gates.open("merge");
  await settled(stage.work);

  assert.equal(stage.kept.get(2)?.stage, "done");
  assert.equal(stage.kept.get(3)?.stage, "review");
  assert.ok(!(await onMain(stage.folder, "app/HELLO-3.md")));
});

for (const point of ["settle", "tests", "fix", "merge"] satisfies Point[]) {
  test(`a restart while the job is at "${point}": it carries on and merges`, async () => {
    const stage = await everyStep();
    const reached = stage.gates.close(point);
    stage.work.merges.add(2, true);
    await reached;
    const work = stage.restart();
    assert.ok(work.merges.of(2), "the job was kept");
    await settled(work);

    assert.equal(stage.kept.get(2)?.stage, "done");
    assert.ok(await onMain(stage.folder, "app/HELLO-2.md"));
    assert.equal(stage.trees.at(-1), await mainTree(stage.folder));
  });
}

test("another computer has the card: nothing is done on it here", async () => {
  let others = false;
  const stage = await inReview({
    more: {
      owning: {
        take: () => Promise.resolve(others ? "Ann's laptop" : null),
        takenBy: () => Promise.resolve(null),
        save: () => Promise.resolve(),
      },
    },
  });
  others = true;
  await mainMoves(stage.folder);
  const said = stage.kept.get(2)?.comments.length;
  stage.work.merges.add(2, true);
  await settled(stage.work);

  assert.equal(stage.kept.get(2)?.stage, "review");
  assert.equal(stage.kept.get(2)?.comments.length, said);
  assert.deepEqual(stage.trees, []);
});
