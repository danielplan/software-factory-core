import assert from "node:assert/strict";
import { test } from "node:test";

import { narrowFlow } from "@software-factory/core";

import { STUCK_LABEL } from "../src/cards/cards.ts";
import { FACTORY_LINE } from "../src/extensions/factory/builder/factory-line.ts";
import { checkProblems } from "../src/extensions/factory/builder/check-result.ts";
import { withoutOpenList } from "../src/extensions/factory/builder/hand-over.ts";
import { readNote } from "../src/extensions/factory/builder/protocol.ts";
import { MERGE_ASK } from "../src/extensions/factory/builder/pull-requests.ts";
import { readRuns } from "../src/extensions/factory/builder/build-runs.ts";
import {
  type Kept,
  now,
  pretendPullRequests,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { notProven, proven } from "./check-stage.ts";
import {
  aCard,
  checksThat,
  mainMoves,
  merging,
  onMain,
  writesHello,
} from "./merge-stage.ts";
import { found } from "./pretend-finish.ts";

// The end of the line: merged only when everything is proven and the checked
// branch holds the newest main, else Review or back to the checks, and
// nothing runs after the merge.

const CHECK = "Your step: Try it";
const checkSays = (result: Parameters<typeof found>[0]) => (prompt: string) =>
  prompt.includes(CHECK) ? found(result) : null;

const notesOf = (card: Kept | undefined) =>
  (card?.comments ?? []).map((one) => readNote(one.body));
const lastOf = (card: Kept | undefined) => card?.comments.at(-1)?.body ?? "";
const stepsOf = (runs: string, card = 2) =>
  readRuns(runs)
    .filter((one) => one.card === card)
    .flatMap((one) => one.steps)
    .map((one) => `${one.step}:${one.outcome}`);

test("everything proven: merged, Done, and the next card is taken at once", async () => {
  const { copy, folder } = await project();
  const kept = aCard(2, 3);
  const { claude } = writesHello();
  const host = merging(folder);
  const { work, runs } = setUp(kept, claude, copy, [], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
    shell: checksThat(),
  });
  work.switch("build", true);
  await settled(work);

  for (const number of [2, 3]) {
    assert.equal(kept.get(number)?.stage, "done");
    assert.deepEqual(notesOf(kept.get(number)), ["started", "merged"]);
    assert.ok(await onMain(folder, `app/HELLO-${String(number)}.md`));
  }
  assert.deepEqual(stepsOf(runs).slice(-2), ["proven:passed", "merge:passed"]);
  assert.doesNotMatch(host.prs.made[0]?.body ?? "", /Not proven/);
});

// Each way not everything is proven, or the card is not to be merged.
const REVIEW: [string, Parameters<typeof found>[0], RegExp][] = [
  [
    "a promise broken",
    {
      promises: [notProven("The greeting shows.", "it does not.")],
      next_step: { answer: "broken", say: "It is broken." },
    },
    /not everything was proven/,
  ],
  [
    "something not checked",
    { promises: [proven("It greets.")], not_checked: ["A phone."] },
    /not everything was checked/,
  ],
  [
    "a limited check",
    {
      promises: [proven("It greets.")],
      limited: "Needs sign-in.",
    },
    /could only look at part/,
  ],
  [
    "proof waived",
    { promises: [], waived: "No proof needed." },
    /not everything was proven/,
  ],
];

for (const [name, result, why] of REVIEW) {
  test(`${name}: Review, with why, and nothing merged`, async () => {
    const { copy, folder } = await project();
    const kept = aCard();
    const { claude } = writesHello(checkSays(result));
    const host = merging(folder);
    const { work } = setUp(kept, claude, copy, [], 1, {
      codeHost: host.codeHost,
      mergeOnGreen: () => true,
      shell: checksThat(),
    });
    work.switch("build", true);
    await settled(work);

    assert.equal(kept.get(2)?.stage, "review");
    assert.match(lastOf(kept.get(2)), why);
    assert.equal(host.prs.made[0]?.state, "OPEN");
  });
}

test("with no feature check on the line, the card is never merged by itself", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const { claude } = writesHello();
  const host = merging(folder);
  const line = narrowFlow(FACTORY_LINE, {
    id: "short",
    name: "Short",
    about: "x",
    leaveOut: ["check-feature"],
  });
  const { work } = setUp(kept, claude, copy, [], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
    shell: checksThat(),
    flow: () => line,
  });
  work.switch("build", true);
  await settled(work);

  assert.equal(kept.get(2)?.stage, "review");
  assert.match(lastOf(kept.get(2)), /no feature check proved it/);
});

test("Merge by itself off: everything proven still waits in Review", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const { claude } = writesHello();
  const host = merging(folder);
  const { work } = setUp(kept, claude, copy, [], 1, {
    codeHost: host.codeHost,
    shell: checksThat(),
  });
  work.switch("build", true);
  await settled(work);

  assert.equal(kept.get(2)?.stage, "review");
  assert.match(lastOf(kept.get(2)), /Merge by itself is off/);
});

test("a code host that cannot merge, or refuses, leaves the card in Review with why", async () => {
  const cannot = await project();
  const first = aCard();
  const one = setUp(first, writesHello().claude, cannot.copy, [], 1, {
    mergeOnGreen: () => true,
    shell: checksThat(),
  });
  one.work.switch("build", true);
  await settled(one.work);
  assert.equal(first.get(2)?.stage, "review");
  assert.match(lastOf(first.get(2)), /cannot merge it by itself/);

  const refuses = await project();
  const second = aCard();
  const prs = pretendPullRequests();
  const two = setUp(second, writesHello().claude, refuses.copy, [], 1, {
    codeHost: {
      ...prs.pullRequests,
      merge: () => Promise.reject(new Error("not allowed")),
    },
    mergeOnGreen: () => true,
    shell: checksThat(),
  });
  two.work.switch("build", true);
  await settled(two.work);
  assert.equal(second.get(2)?.stage, "review");
  assert.match(lastOf(second.get(2)), /did not merge it \(not allowed\)/);
});

test("main moved: the card is checked again with it, then merged; red there is fixed in In progress and main is untouched", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const { claude, prompts } = writesHello();
  const host = merging(folder);
  const stages: string[] = [];
  const { work, runs } = setUp(kept, claude, copy, [], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
    // Main moves while the first checks run; the second ones are red.
    shell: checksThat(
      async (run) => {
        stages.push(kept.get(2)?.stage ?? "");
        if (run === 1) await mainMoves(folder, "MOVED.md");
        assert.ok(!(await onMain(folder, "app/HELLO-2.md")));
      },
      (run) => run === 2,
    ),
  });
  work.switch("build", true);
  await settled(work);

  assert.equal(kept.get(2)?.stage, "done");
  assert.deepEqual(stages, ["doing", "doing", "doing"]);
  assert.ok(prompts.some((one) => one.includes("1 test failed")));
  assert.deepEqual(stepsOf(runs).slice(-8), [
    "merge:failed",
    "checks:failed",
    "fix-checks:passed",
    "checks:passed",
    "check-feature:passed",
    "pull-request:passed",
    "proven:passed",
    "merge:passed",
  ]);
  assert.ok(await onMain(folder, "MOVED.md"));
  assert.ok(await onMain(folder, "app/HELLO-2.md"));
});

test("main moving every time: Review after the limit, with why", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const host = merging(folder);
  const { work, runs } = setUp(kept, writesHello().claude, copy, [], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
    shell: checksThat(() => mainMoves(folder)),
  });
  work.switch("build", true);
  await settled(work);

  assert.equal(kept.get(2)?.stage, "review");
  assert.match(lastOf(kept.get(2)), /Main moved on.*It happened 4 times/s);
  assert.equal(stepsOf(runs).filter((one) => one === "merge:failed").length, 4);
  assert.equal(host.prs.made[0]?.state, "OPEN");
});

test("two cards check at the same time, neither waits, and the second brings the first in", async () => {
  const { copy, folder } = await project();
  const kept = aCard(2, 3);
  const host = merging(folder);
  let started = 0;
  let together = false;
  const { work, runs } = setUp(kept, writesHello().claude, copy, [], 2, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
    shell: checksThat(async () => {
      started += 1;
      // Each of the first two waits until the other runs too.
      for (let i = 0; i < 200 && started < 2; i++)
        await new Promise((done) => setTimeout(done, 25));
      if (started >= 2) together = true;
    }),
  });
  work.switch("build", true);
  await settled(work);

  assert.ok(together);
  assert.equal(kept.get(2)?.stage, "done");
  assert.equal(kept.get(3)?.stage, "done");
  const moved = [...stepsOf(runs, 2), ...stepsOf(runs, 3)].filter(
    (one) => one === "merge:failed",
  );
  assert.equal(moved.length, 1);
  assert.ok(await onMain(folder, "app/HELLO-2.md"));
  assert.ok(await onMain(folder, "app/HELLO-3.md"));
});

test("another computer merged in between: merged all the same, and a card says to check main", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const host = merging(folder, () => mainMoves(folder, "BETWEEN.md"));
  const { work } = setUp(kept, writesHello().claude, copy, [], 1, {
    codeHost: host.codeHost,
    mergeOnGreen: () => true,
    shell: checksThat(),
  });
  work.switch("build", true);
  await settled(work);

  assert.equal(kept.get(2)?.stage, "done");
  const made = kept.get(3);
  assert.equal(made?.title, "Check main: A greeting 2");
  assert.equal(made.stage, "backlog");
  assert.ok(made.labels?.includes(STUCK_LABEL));
  assert.match(lastOf(kept.get(2)), /#3 waits in \*\*Backlog\*\*/);
});

test("the owner's Merge with something open goes through the same steps, and counts as the yes", async () => {
  const { copy, folder } = await project();
  const kept = aCard();
  const { claude, prompts } = writesHello(
    checkSays({
      promises: [notProven("The greeting shows.", "it does not.")],
      next_step: { answer: "broken", say: "It is broken." },
    }),
  );
  const host = merging(folder);
  const { work } = setUp(kept, claude, copy, [], 1, {
    codeHost: host.codeHost,
    shell: checksThat(),
  });
  work.switch("build", true);
  await settled(work);
  const card = kept.get(2);
  assert.ok(card);
  assert.equal(card.stage, "review");
  const turns = prompts.length;

  await mainMoves(folder);
  card.comments.push({
    author: "owner",
    body: MERGE_ASK,
    at: now(),
    where: "card",
  });
  card.stage = "todo";
  await work.refresh();
  await settled(work);

  assert.equal(kept.get(2)?.stage, "done");
  assert.equal(prompts.length, turns);
  assert.ok(await onMain(folder, "app/HELLO-2.md"));
});

// #850 merged by itself with a list of what was not proven. Such lines are
// now part of what the check must answer.
const DOUBTS = [
  "The clash question was not opened on a phone.",
  "German and Italian were not looked at.",
];

test("a check that leaves out a doubt of the builder is refused, naming it", () => {
  const input = {
    promises: [proven("It greets.", { doubts: [1] })],
  };
  const problems = checkProblems(input, "/nowhere", DOUBTS);
  assert.equal(problems.length, 1);
  assert.match(problems[0] ?? "", /doubt 2 \("German and Italian/);
  assert.deepEqual(
    checkProblems(
      { promises: [proven("It greets.", { doubts: [1, 2] })] },
      "/nowhere",
      DOUBTS,
    ),
    [],
  );
});

test("the builder's own list of what is open is left out of the description", () => {
  assert.equal(
    withoutOpenList(
      "# Title\n\nBuilt.\n\n### Not proven\n\n- A phone.\n\n## Screenshots\n\nx",
    ),
    "# Title\n\nBuilt.\n\n## Screenshots\n\nx",
  );
  assert.equal(withoutOpenList("Built.\n\n### Not proven\n\n- A"), "Built.");
});
