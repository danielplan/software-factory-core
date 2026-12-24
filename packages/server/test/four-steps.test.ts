import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";

import {
  BuildRun,
  readRuns,
} from "../src/extensions/factory/builder/build-runs.ts";
import { pretendClaude, project, settled, setUp } from "./builder-stage.ts";
import { proven } from "./check-stage.ts";
import { aCard, checksThat, mainMoves, merging } from "./merge-stage.ts";
import { found } from "./pretend-finish.ts";

// Build, all tests, try it, merge: the same code is never tested twice, and
// Try it is not made again while the product stays as it was.

const TRY = "Your step: Try it";

type Walk = {
  // Files Try it writes, from the copy's top.
  writes?: string[];
  // Whether main moves while Try it runs.
  moves?: boolean;
  // Which run of the checks is red.
  red?: (run: number) => boolean;
};

async function walk({ writes = [], moves = false, red }: Walk) {
  const { copy, folder } = await project();
  const kept = aCard();
  const order: string[] = [];
  const prompts: string[] = [];
  const { claude } = pretendClaude((options) => {
    if (options.prompt.includes("building card"))
      writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    if (options.prompt.includes("make the checks pass"))
      writeFileSync(join(options.cwd, "app", "FIX.md"), "fixed");
    if (options.prompt.includes(TRY))
      return found({ promises: [proven("It greets.")] });
    return "Done.\nSTATUS: done";
  });
  const tries: Parameters<typeof setUp>[1] = {
    run: async (options) => {
      prompts.push(options.prompt);
      if (options.prompt.includes(TRY)) {
        order.push("try");
        for (const file of writes) {
          mkdirSync(dirname(join(options.cwd, file)), { recursive: true });
          writeFileSync(join(options.cwd, file), "a word");
        }
        if (moves) await mainMoves(folder, "MOVED.md");
      }
      return await claude.run(options);
    },
  };
  const { work, runs } = setUp(kept, tries, copy, [], 1, {
    codeHost: merging(folder).codeHost,
    mergeOnGreen: () => true,
    shell: checksThat((run) => {
      order.push(`tests ${String(run)}`);
      return Promise.resolve();
    }, red),
  });
  work.switch("build", true);
  await settled(work);
  return { card: kept.get(2), order, prompts, runs };
}

test("a card straight through: all tests run once, Try it once", async () => {
  const { card, order } = await walk({});
  assert.equal(card?.stage, "done");
  assert.deepEqual(order, ["tests 1", "try"]);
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
    writes: ["app/WORD.md"],
    red: (run) => run === 2,
  });
  assert.deepEqual(order, ["tests 1", "try", "tests 2", "tests 3", "try"]);
  assert.match(prompts.at(-1) ?? "", /Look again at what that change touches/);
  assert.match(
    prompts.at(-1) ?? "",
    /git show [0-9a-f]{40}:factory\/runs\/issue-2-feature-check\.md/,
  );
});

// A job the factory closed on goes on where it was.
async function restarted(tried: { at: string; stale: boolean } | null) {
  const { copy } = await project();
  const kept = aCard();
  const { claude, prompts } = pretendClaude((options) =>
    options.prompt.includes(TRY)
      ? found({ promises: [proven("It greets.")] })
      : "Done.\nSTATUS: done",
  );
  const { work, runs, checks } = setUp(kept, claude, copy, []);
  const cut = new BuildRun(runs, 2, () => new Date(0));
  cut.begin("implement");
  cut.end("passed", null);
  cut.keep({
    built: { description: "Added a greeting." },
    ...(tried ? { tried } : {}),
  });
  work.switch("build", true);
  await settled(work);
  const last = readRuns(runs)
    .filter((one) => one.card === 2)
    .at(-1);
  return { prompts, checks, steps: last?.steps.map((one) => one.step) ?? [] };
}

test("after a restart, Build that finished is not run again", async () => {
  const { prompts, steps } = await restarted(null);
  assert.ok(!prompts.some((one) => one.includes("building card")));
  assert.ok(steps.includes("checks"));
  assert.ok(!steps.includes("implement"));
});
