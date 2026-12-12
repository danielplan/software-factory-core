import assert from "node:assert/strict";
import { test } from "node:test";

import type { ActivityView } from "../src/api.ts";
import { withPlan } from "../src/cards/cards.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";

// A running card's line goes out on its own: the page need not read the
// whole state again for each line a build writes.

test("a build's line is an activity of its card, not a change of the whole state", async () => {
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
  const { claude: inner } = pretendClaude(() => "Done.\nSTATUS: done");
  let changes = 0;
  // How many whole-state changes each line of the build caused.
  const perLine: number[] = [];
  const claude = {
    run: (options: Parameters<typeof inner.run>[0]) => {
      const before = changes;
      const answer = inner.run(options);
      perLine.push(changes - before);
      return answer;
    },
  };
  const activities: ActivityView[] = [];
  const { work } = setUp(
    kept,
    claude,
    copy,
    [true],
    1,
    {},
    {
      onChange: () => {
        changes += 1;
      },
      onActivity: (activity) => activities.push(activity),
    },
  );
  work.switch("build", true);
  await settled(work);

  assert.ok(perLine.length > 0);
  assert.deepEqual(
    perLine.filter((one) => one > 0),
    [],
  );
  assert.ok(activities.length > 0);
  for (const one of activities) {
    assert.equal(one.number, 2);
    assert.equal(one.activity, one.steps.at(-1));
  }
  // Each line adds to the card's steps: the last activity has them all.
  assert.deepEqual(
    activities.at(-1)?.steps,
    activities.map((one) => one.activity),
  );
});
