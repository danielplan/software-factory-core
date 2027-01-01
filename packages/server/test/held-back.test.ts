import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout } from "node:timers/promises";

import {
  holdFirst,
  MERGE_GOES_FIRST,
  MERGE_HOLD_OVER,
} from "@software-factory/core";

import { sayingWhenHeld } from "../src/extensions/factory/builder/goes-first.ts";
import {
  addStep,
  startJob,
} from "../src/extensions/factory/builder/running.ts";
import { pretendClaude, project, settled, setUp } from "./builder-stage.ts";
import type { Kept } from "./builder-stage.ts";

// A card whose checks are held back by a card being merged says so for as
// long as they are.

test("a card built while a merge goes first says so through its checks", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [2, { title: "Greet", stage: "todo", body: "Say hello.", comments: [] }],
  ]);
  const merge = holdFirst();
  const said: (string | null | undefined)[] = [];
  const claude = pretendClaude(({ cwd }) => {
    writeFileSync(join(cwd, "app", "HELLO.md"), "Hello");
    return "Added a greeting.\nSTATUS: done";
  }).claude;
  const { work } = setUp(
    kept,
    claude,
    copy,
    [],
    1,
    {
      shell: (_cwd, command) => {
        if (command === "npm test")
          said.push(work.view().builder.working?.activity);
        return Promise.resolve({ ok: true, output: "" });
      },
    },
    { onActivity: () => undefined },
  );
  try {
    work.switch("build", true, "by the test");
    await settled(work);
  } finally {
    merge();
  }
  assert.ok(said.length > 0, "the checks ran");
  assert.deepEqual([...new Set(said)], [MERGE_GOES_FIRST]);
});

test("the line goes back to the step when the merge is through", async () => {
  const job = { kind: "build", number: 2, lane: "build" } as const;
  const { running } = startJob(new Map(), job, "Greet");
  let line: string | null = null;
  const onActivity = (said: string) => {
    line = addStep(running, said).activity;
  };
  const merge = holdFirst();
  await sayingWhenHeld(
    { onActivity },
    async () => {
      onActivity("Checking App: npm test");
      assert.equal(line, MERGE_GOES_FIRST);
      merge();
      while (line === MERGE_GOES_FIRST) await setTimeout(5);
      assert.equal(line, "Checking App: npm test");
    },
    5,
  );
  assert.ok(!running.steps.includes(MERGE_HOLD_OVER), "it is no step");
});
