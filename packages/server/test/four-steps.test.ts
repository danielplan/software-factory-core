import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import {
  reviewedIn,
  reviewedOf,
} from "../src/extensions/factory/builder/review-note.ts";
import { MERGE_ASK } from "../src/extensions/factory/builder/pull-requests.ts";
import {
  BuildRun,
  readRuns,
} from "../src/extensions/factory/builder/build-runs.ts";
import {
  now,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { notProven, proven } from "./check-stage.ts";
import { aCard, checksThat, mainMoves, merging } from "./merge-stage.ts";
import { found } from "./pretend-finish.ts";
import { isBuild, isTry, isRedTests, isClash } from "./step-prompts.ts";

// Build, all tests, try it, merge: the same code is never tested twice, and
// Try it is not made again while the product stays as it was.

type Walk = {
  // Files Try it writes, from the copy's top.
  writes?: string[];
  // Whether main moves while Try it runs.
  moves?: boolean;
  // Which run of the checks is red.
  red?: (run: number) => boolean;
  // Whether main moves with a clash against what was built.
  clashes?: boolean;
  merges?: boolean;
  // What Try it answers from its second turn on; none: as its first.
  again?: string;
  // The ticked page Build leaves; Try it then ends without writing one.
  builtPage?: string;
};

async function walk({
  writes = [],
  moves = false,
  red,
  clashes = false,
  merges = true,
  again,
  builtPage,
}: Walk) {
  const { copy, folder } = await project();
  const kept = aCard();
  const order: string[] = [];
  const prompts: string[] = [];
  const { claude } = pretendClaude((options) => {
    if (isBuild(options.prompt))
      writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    if (isBuild(options.prompt) && builtPage) {
      const page = join(options.cwd, "factory", "runs", "issue-2.md");
      mkdirSync(dirname(page), { recursive: true });
      writeFileSync(page, builtPage);
      return "STATUS: done";
    }
    if (isTry(options.prompt) && builtPage)
      return 'FOUND: {"promises":[]}\nSTATUS: done';
    if (isRedTests(options.prompt))
      writeFileSync(join(options.cwd, "app", "FIX.md"), "fixed");
    if (isTry(options.prompt))
      return again !== undefined &&
        order.filter((one) => one === "try").length > 1
        ? again
        : found({ promises: [proven("It greets.")] });
    return "Done.\nSTATUS: done";
  });
  const tries: Parameters<typeof setUp>[1] = {
    run: async (options) => {
      prompts.push(options.prompt);
      // Settles the clash as the skill says: merge, keep both, commit.
      if (isClash(options.prompt)) {
        const git = (...args: string[]) =>
          run("git", ["-C", options.cwd, ...args]);
        // The merge stops at the clash.
        await git("merge", "origin/main").catch(() => undefined);
        writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello, both");
        await git("add", "app");
        await git("commit", "--no-edit");
      }
      if (isTry(options.prompt)) {
        order.push("try");
        for (const file of writes) {
          mkdirSync(dirname(join(options.cwd, file)), { recursive: true });
          writeFileSync(join(options.cwd, file), "a word");
        }
        if (moves) await mainMoves(folder, "MOVED.md");
        if (clashes && order.filter((one) => one === "try").length === 1)
          await mainMoves(folder, "app/HELLO.md", "Another hello");
      }
      return await claude.run(options);
    },
  };
  const { work, runs } = setUp(kept, tries, copy, [], 1, {
    codeHost: merging(folder).codeHost,
    mergeOnGreen: () => merges,
    shell: checksThat((run) => {
      order.push(`tests ${String(run)}`);
      return Promise.resolve();
    }, red),
  });
  work.switch("build", true);
  await settled(work);
  return { card: kept.get(2), order, prompts, runs, work, kept, folder };
}

// The card waits in Review, main moves, and the owner presses Merge: the
// order of tests and Try it from then on.
async function ownersMerge(
  moved: [file: string, text: string],
  how: Walk = {},
  // What the card's runs keep is left out, as the line before 0.16.6 wrote.
  { before0166 = false } = {},
) {
  const world = await walk({ ...how, merges: false });
  const card = world.kept.get(2);
  assert.equal(card?.stage, "review");
  if (before0166) {
    const file = JSON.parse(readFileSync(world.runs, "utf8")) as {
      runs: { kept?: unknown }[];
    };
    for (const one of file.runs) delete one.kept;
    writeFileSync(world.runs, JSON.stringify(file));
  }
  await mainMoves(world.folder, ...moved);
  card.comments.push({
    author: "owner",
    body: MERGE_ASK,
    at: now(),
    where: "card",
  });
  card.stage = "todo";
  const before = world.order.length;
  await world.work.refresh();
  await settled(world.work);
  return { card, order: world.order.slice(before), prompts: world.prompts };
}

const CLASH: [string, string] = ["app/HELLO.md", "Another hello"];
const CLEAN: [string, string] = ["MOVED.md", "Another card"];

test("the owner's Merge, main merges cleanly: tested again, not tried", async () => {
  const { card, order } = await ownersMerge(CLEAN);
  assert.equal(card.stage, "done");
  assert.deepEqual(order, ["tests 2"]);
});

test("the owner's Merge with a clash in the product: tried again, then merged", async () => {
  const { card, order, prompts } = await ownersMerge(CLASH);
  assert.deepEqual(order, ["tests 2", "try"]);
  assert.match(prompts.at(-1) ?? "", /You are asked again: the card was tried/);
  assert.equal(card.stage, "done");
});

test("the owner's Merge with red tests: tried after the fix, then merged", async () => {
  const { card, order } = await ownersMerge(CLEAN, { red: (run) => run === 2 });
  assert.deepEqual(order, ["tests 2", "tests 3", "try"]);
  assert.equal(card.stage, "done");
});

test("a card in Review from before 0.16.6, merged with a clash: tried again", async () => {
  const { order } = await ownersMerge(CLASH, {}, { before0166: true });
  assert.deepEqual(order.slice(-1), ["try"]);
});

test("after the owner's Merge, Try it asks for changes: Review, with them", async () => {
  const { card, order } = await ownersMerge(CLASH, {
    again: "Say goodbye too.\nSTATUS: back",
  });
  assert.deepEqual(order, ["tests 2", "try"]);
  assert.equal(card.stage, "review");
  assert.match(card.comments.at(-1)?.body ?? "", /Say goodbye too\./);
  // The result from before the change no longer says it is ready.
  assert.equal(reviewedOf(card.comments.at(-1)?.body ?? "")?.word, "broken");
  assert.equal(reviewedIn(card.comments)?.word, "broken");
});

const TWO = [
  proven("It greets."),
  notProven("The page on a phone.", "Not opened."),
];

test("after the owner's Merge, Try it finds something newly open and still says works: merged", async () => {
  const { card } = await ownersMerge(CLASH, {
    again: found({ promises: TWO }),
  });
  assert.equal(card.stage, "done");
});

test("after the owner's Merge, Try it says it needs a person: Review", async () => {
  const { card } = await ownersMerge(CLASH, {
    again: found({ promises: TWO }, "needs-you"),
  });
  assert.equal(card.stage, "review");
  assert.match(card.comments.at(-1)?.body ?? "", /no longer says it works/);
});

test("a card straight through: all tests run once, Try it once", async () => {
  const { card, order } = await walk({});
  assert.equal(card?.stage, "done");
  assert.deepEqual(order, ["tests 1", "try"]);
});

test("Try it writes no page: Build's own ticks never merge the card", async () => {
  const { card } = await walk({ builtPage: "- [x] Built and looked at\n" });
  assert.equal(card?.stage, "review");
});

test("Try it fixes a word in the product: all tests run again, Try it does not", async () => {
  const { card, order } = await walk({ writes: ["app/WORD.md"] });
  assert.equal(card?.stage, "done");
  assert.deepEqual(order, ["tests 1", "try", "tests 2"]);
});

test("Try it writes only in the runs folder: neither runs again", async () => {
  const { card, order } = await walk({
    writes: ["factory/runs/issue-2-note.md"],
  });
  assert.equal(card?.stage, "done");
  assert.deepEqual(order, ["tests 1", "try"]);
});

test("main moved before the merge: all tests run again, Try it does not", async () => {
  const { card, order } = await walk({ moves: true });
  assert.equal(card?.stage, "done");
  assert.deepEqual(order, ["tests 1", "try", "tests 2"]);
});

test("red tests: Try it does not start before they are green", async () => {
  const { order } = await walk({ red: (run) => run === 1 });
  assert.deepEqual(order, ["tests 1", "tests 2", "try"]);
});

test("red tests after Try it: it looks again at what the fix touches", async () => {
  const { order, prompts } = await walk({
    merges: false,
    writes: ["app/WORD.md"],
    red: (run) => run === 2,
  });
  assert.deepEqual(order, ["tests 1", "try", "tests 2", "tests 3", "try"]);
  assert.match(prompts.at(-1) ?? "", /You are asked again: the card was tried/);
  assert.match(prompts.at(-1) ?? "", /The card's page holds this now/);
});

test("red in the merge line after Try it: fixed once and merged, not tried again", async () => {
  const { card, order } = await walk({
    writes: ["app/WORD.md"],
    red: (run) => run === 2,
  });
  assert.equal(card?.stage, "done");
  assert.deepEqual(order, ["tests 1", "try", "tests 2", "tests 3"]);
});

test("main clashed as a card merged by itself: settled, tested and merged, not tried again", async () => {
  const { card, order } = await walk({ clashes: true });
  assert.equal(card?.stage, "done");
  assert.deepEqual(order, ["tests 1", "try", "tests 2"]);
});

// The factory closed right after `last`: the run is cut there, then taken up.
async function closedAfter(last: string, forgetTried = false) {
  const { order, runs, work, kept } = await walk({ merges: false });
  const file = JSON.parse(readFileSync(runs, "utf8")) as {
    runs: {
      ended: string | null;
      steps: { step: string }[];
      kept: Record<string, unknown>;
    }[];
  };
  const cut = file.runs.at(-1);
  assert.ok(cut);
  cut.ended = null;
  cut.steps = cut.steps.slice(
    0,
    cut.steps.findIndex((one) => one.step === last) + 1,
  );
  // Undefined is left out of the file.
  if (forgetTried) cut.kept.tried = undefined;
  writeFileSync(runs, JSON.stringify(file));
  const card = kept.get(2);
  assert.ok(card);
  card.stage = "todo";
  const before = order.length;
  work.switch("build", false);
  work.switch("build", true);
  await settled(work);
  return order.slice(before);
}

test("closed while the feature was tried: the tests are not run again", async () => {
  assert.deepEqual(await closedAfter("checks", true), ["try"]);
});

test("closed after Try it: neither the tests nor Try it run again", async () => {
  assert.deepEqual(await closedAfter("check-feature"), []);
});

// A job the factory closed on goes on where it was.
async function restarted(tried: { at: string; stale: boolean } | null) {
  const { copy } = await project();
  const kept = aCard();
  const { claude, prompts } = pretendClaude((options) =>
    isTry(options.prompt)
      ? found({ promises: [proven("It greets.")] })
      : "Done.\nSTATUS: done",
  );
  const { work, runs, checks } = setUp(kept, claude, copy, []);
  const cut = new BuildRun(runs, 2, () => new Date(0));
  cut.begin("implement");
  cut.end("passed", null);
  cut.keep({
    built: true,
    ...(tried ? { tried } : {}),
  });
  work.switch("build", true);
  await settled(work);
  const last = readRuns(runs)
    .filter((one) => one.card === 2)
    .at(-1);
  return { prompts, checks, steps: last?.steps.map((one) => one.step) ?? [] };
}

// The order of tests and Try it for a run that stopped for the owner, in the
// line before 0.16.6 (nothing kept).
test("a card stopped at the old feature check is tested before it is tried", async () => {
  const { copy } = await project();
  const { claude } = pretendClaude((options) =>
    isTry(options.prompt)
      ? found({ promises: [proven("It greets.")] })
      : "Done.\nSTATUS: done",
  );
  const { work, runs } = setUp(aCard(), claude, copy, []);
  const cut = new BuildRun(runs, 2, () => new Date(0));
  cut.begin("check-feature");
  cut.end("stopped", null);
  cut.finish();
  work.switch("build", true);
  await settled(work);
  const steps =
    readRuns(runs)
      .at(-1)
      ?.steps.map((one) => one.step) ?? [];
  assert.ok(steps.indexOf("checks") >= 0);
  assert.ok(steps.indexOf("checks") < steps.indexOf("check-feature"));
});

test("after a restart, Build that finished is not run again", async () => {
  const { prompts, steps } = await restarted(null);
  assert.ok(!prompts.some((one) => isBuild(one)));
  assert.ok(steps.includes("checks"));
  assert.ok(!steps.includes("implement"));
});
