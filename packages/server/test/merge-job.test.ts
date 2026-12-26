import assert from "node:assert/strict";
import { test } from "node:test";

import {
  askMark,
  readAsk,
} from "../src/extensions/factory/builder/protocol.ts";
import { settled } from "./builder-stage.ts";
import {
  inReview,
  lastOf,
  mainTree,
  mergeSteps,
  notesOf,
} from "./merge-job-stage.ts";
import { mainMoves, onMain } from "./merge-stage.ts";

// Merge does it on the spot: main brought in, a clash settled, all tests run
// on exactly the merged code, and merged, with nothing built or tried again.

const noBuild = (prompts: string[]) => {
  assert.ok(
    !prompts.some((one) => /building card|Your step: Try it/.test(one)),
    "nothing is built or tried again",
  );
};

test("main unchanged: merged with no tests and no agent", async () => {
  const stage = await inReview();
  stage.work.merges.add(2, true);
  await settled(stage.work);

  assert.equal(stage.kept.get(2)?.stage, "done");
  assert.deepEqual(stage.trees, []);
  assert.deepEqual(stage.prompts, []);
  assert.ok(await onMain(stage.folder, "app/HELLO-2.md"));
});

test("main moved without a clash: brought in, all tests once, merged, no agent", async () => {
  const stage = await inReview();
  await mainMoves(stage.folder, "MOVED.md");
  stage.work.merges.add(2, true);
  await settled(stage.work);

  assert.equal(stage.kept.get(2)?.stage, "done");
  assert.deepEqual(mergeSteps(stage.runs), ["sync", "checks", "merge"]);
  assert.deepEqual(stage.prompts, []);
  assert.equal(stage.trees.length, 1);
  assert.equal(stage.trees[0], await mainTree(stage.folder));
  assert.deepEqual(notesOf(stage.kept.get(2)).at(-1), "merged");
});

test("a clash: only it is settled, then all tests, then merged, with what changed on the card", async () => {
  const stage = await inReview();
  await mainMoves(stage.folder, "app/HELLO-2.md", "Hi");
  stage.work.merges.add(2, true);
  await settled(stage.work);

  assert.equal(stage.kept.get(2)?.stage, "done");
  assert.deepEqual(mergeSteps(stage.runs), [
    "sync",
    "resolve-conflicts",
    "sync",
    "checks",
    "merge",
  ]);
  assert.equal(stage.prompts.length, 1);
  assert.equal(stage.trees.length, 1);
  assert.equal(stage.trees[0], await mainTree(stage.folder));
  assert.match(lastOf(stage.kept.get(2)), /Kept both greetings/);
});

test("a clash that cannot be settled: Review with one question, nothing merged", async () => {
  const stage = await inReview({ cannotSettle: true });
  await mainMoves(stage.folder, "app/HELLO-2.md", "Hi");
  const before = await mainTree(stage.folder);
  stage.work.merges.add(2, true);
  await settled(stage.work);

  assert.equal(stage.kept.get(2)?.stage, "review");
  assert.match(lastOf(stage.kept.get(2)), /Nothing was merged.*HELLO-2\.md/s);
  assert.equal(await mainTree(stage.folder), before);
});

test("tests red once: fixed in one round, then merged", async () => {
  const stage = await inReview({ red: (n) => n === 1 });
  await mainMoves(stage.folder);
  stage.work.merges.add(2, true);
  await settled(stage.work);

  assert.equal(stage.kept.get(2)?.stage, "done");
  assert.deepEqual(mergeSteps(stage.runs), [
    "sync",
    "checks",
    "fix-checks",
    "checks",
    "merge",
  ]);
  noBuild(stage.prompts);
});

test("tests red twice: Review with one question, nothing merged", async () => {
  const stage = await inReview({ red: () => true });
  await mainMoves(stage.folder);
  const before = await mainTree(stage.folder);
  stage.work.merges.add(2, true);
  await settled(stage.work);

  assert.equal(stage.kept.get(2)?.stage, "review");
  assert.match(lastOf(stage.kept.get(2)), /still red after one round/);
  assert.equal(await mainTree(stage.folder), before);
  assert.equal(stage.prompts.length, 1);
});

test("main moving during the tests: it starts again from there, three times at most", async () => {
  const once = await inReview({
    during: async (n, folder) => {
      if (n === 1) await mainMoves(folder);
    },
  });
  await mainMoves(once.folder);
  once.work.merges.add(2, true);
  await settled(once.work);
  assert.equal(once.kept.get(2)?.stage, "done");
  assert.equal(once.trees.length, 2);
  assert.equal(once.trees[1], await mainTree(once.folder));

  const always = await inReview({
    during: async (_n, folder) => {
      await mainMoves(folder);
    },
  });
  await mainMoves(always.folder);
  always.work.merges.add(2, true);
  await settled(always.work);
  assert.equal(always.kept.get(2)?.stage, "review");
  assert.equal(always.trees.length, 4);
  assert.match(lastOf(always.kept.get(2)), /Main moved on.*4 times/s);
});

test("with the builder off, waiting to restart and no free place, the merge runs", async () => {
  const stage = await inReview({ places: 1 });
  stage.work.hold("A new Kobble waits.");
  await mainMoves(stage.folder);
  stage.work.merges.add(2, true);
  assert.equal(stage.work.busy(), true);
  await settled(stage.work);
  assert.equal(stage.kept.get(2)?.stage, "done");
  assert.equal(stage.work.busy(), false);
});

test("three merges pressed at once: the first alone, the two behind it together, main passes its tests", async () => {
  const stage = await inReview({ cards: [2, 3, 4], places: 3 });
  await mainMoves(stage.folder);
  const gate = stage.gates.close("tests");
  for (const number of [2, 3, 4]) stage.work.merges.add(number, true);
  await gate;
  assert.equal(stage.work.merges.of(2)?.phase, "tests");
  assert.deepEqual(stage.work.merges.of(3), {
    phase: "waiting",
    resolve: false,
    after: 2,
  });
  assert.equal(stage.work.merges.of(4)?.after, 3);
  stage.gates.open("tests");
  await settled(stage.work);

  for (const number of [2, 3, 4]) {
    assert.equal(stage.kept.get(number)?.stage, "done");
    assert.ok(await onMain(stage.folder, `app/HELLO-${String(number)}.md`));
  }
  assert.equal(stage.trees.length, 2);
  assert.equal(stage.trees.at(-1), await mainTree(stage.folder));
});

test("Resolve: main brought in and tested on the spot, nothing merged", async () => {
  const stage = await inReview();
  await mainMoves(stage.folder, "app/HELLO-2.md", "Hi");
  const before = await mainTree(stage.folder);
  stage.work.merges.add(2, false);
  await settled(stage.work);

  assert.equal(stage.kept.get(2)?.stage, "review");
  assert.equal(stage.trees.length, 1);
  assert.equal(await mainTree(stage.folder), before);
  assert.equal(notesOf(stage.kept.get(2)).at(-1), "caught-up");
  assert.match(lastOf(stage.kept.get(2)), /Kept both greetings/);
});

test("Merge pressed while a Resolve runs: it merges once the tests passed", async () => {
  const stage = await inReview();
  await mainMoves(stage.folder, "app/HELLO-2.md", "Hi");
  const reached = stage.gates.close("tests");
  stage.work.merges.add(2, false);
  await reached;
  stage.work.merges.add(2, true);
  stage.gates.open("tests");
  await settled(stage.work);

  assert.equal(stage.kept.get(2)?.stage, "done");
  assert.ok(await onMain(stage.folder, "app/HELLO-2.md"));
  assert.equal(notesOf(stage.kept.get(2)).at(-1), "merged");
  assert.equal(stage.trees.length, 1, "the same code is not tested twice");
  assert.equal(stage.trees[0], await mainTree(stage.folder));
});

test("Merge pressed while a Resolve gets stuck: the one question stands", async () => {
  const stage = await inReview({ cannotSettle: true });
  await mainMoves(stage.folder, "app/HELLO-2.md", "Hi");
  const reached = stage.gates.close("settle");
  stage.work.merges.add(2, false);
  await reached;
  stage.work.merges.add(2, true);
  stage.gates.open("settle");
  await settled(stage.work);

  assert.equal(stage.kept.get(2)?.stage, "review");
  assert.equal(
    notesOf(stage.kept.get(2)).filter((note) => note === "blocked").length,
    1,
  );
  assert.ok(!mergeSteps(stage.runs).includes("merge"));
});

test("a clash the agent asks about: its question and answers are on the card", async () => {
  const stage = await inReview({
    cannotSettle: askMark({
      about: "",
      where: "",
      question:
        "Which greeting stays: 'Hi' (main) or 'Hello' (this card), or both?",
      answers: [
        { key: "A", answer: "Hi", means: "Main's greeting stays." },
        { key: "B", answer: "Hello", means: "The card's replaces it." },
      ],
      suggested: "A",
    }),
  });
  await mainMoves(stage.folder, "app/HELLO-2.md", "Hi");
  stage.work.merges.add(2, true);
  await settled(stage.work);

  const card = stage.kept.get(2);
  const said = lastOf(card);
  assert.equal(notesOf(card).at(-1), "blocked");
  assert.match(said, /Nothing was merged.*HELLO-2\.md/s);
  assert.match(said, /'Hi' \(main\) or 'Hello' \(this card\)/);
  assert.match(said, /press \*\*Merge\*\* again/);
  // The merge is given up after the question: nothing is "still open".
  assert.doesNotMatch(said, /Finished so far:/);
  assert.deepEqual(
    readAsk(said)?.answers.map((one) => one.answer),
    ["Hi", "Hello"],
  );
});
