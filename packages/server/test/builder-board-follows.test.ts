import assert from "node:assert/strict";
import { test } from "node:test";

import { withPlan } from "../src/cards/cards.ts";
import type { BoardWork } from "../src/extensions/factory/builder/board-work.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";

// A board that sends no events of its own (a board on this computer) is read
// again when the builder takes a card and goes from step to step, so the page
// shows the card where it is without anyone pressing "Read it again".

test("a card the builder takes is seen in Building, with its step, while it is built, without a press", async () => {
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
  const { claude } = pretendClaude(() => "Done.\nSTATUS: done");
  let work: BoardWork | null = null;
  // What the page is told while the builder is at work on the card: the
  // column it shows the card in, and the step in its chip.
  const seen: { stage: string | null; step: string | null }[] = [];
  const set = setUp(
    kept,
    claude,
    copy,
    [true],
    1,
    {},
    {
      // As the factory sets it up: the step comes from the builder's own job.
      local: (number) => set.jobs.status.localOf(number),
      onChange: () => {
        const view = work?.view();
        const card = view?.cards.find((one) => one.number === 2);
        if (view?.builder.working && card)
          seen.push({ stage: card.stage, step: card.sign?.step ?? null });
      },
    },
  );
  work = set.work;
  work.switch("build", true);
  await settled(work);

  assert.ok(
    seen.some((one) => one.stage === "doing"),
    `never seen in Building while built: ${JSON.stringify(seen)}`,
  );
  // Its steps follow the builder: more than the one it was taken in.
  const steps = new Set(
    seen.filter((one) => one.stage === "doing").map((one) => one.step),
  );
  assert.ok(steps.size > 1, `one step only: ${JSON.stringify([...steps])}`);
});
