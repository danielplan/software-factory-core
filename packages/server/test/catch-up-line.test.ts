import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { catchUpFlow, orderFlow } from "@software-factory/core";

import type { Message } from "../src/code-host.ts";
import { extension as factory } from "../src/extensions/factory/index.ts";
import { onlyCatchesUp } from "../src/extensions/factory/builder/decide.ts";
import {
  markComment,
  type Note,
} from "../src/extensions/factory/builder/protocol.ts";
import { RESOLVE_ASK } from "../src/extensions/factory/builder/pull-requests.ts";
import { readRuns } from "../src/extensions/factory/builder/build-runs.ts";
import { withPlan } from "../src/cards/cards.ts";
import {
  type Kept,
  now,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { isBuild } from "./step-prompts.ts";

// A card built already that only needs the newest main (Resolve, or merge
// on green that found main moved on) walks the runner's steps and their
// fixers, not the whole line again.

test("the catch-up line keeps the runner's steps and their fixers", () => {
  const flow = catchUpFlow(orderFlow([factory]));
  assert.deepEqual(
    flow.line.map((step) => step.id),
    ["take", "sync", "checks", "pull-request", "proven", "merge"],
  );
  assert.deepEqual(
    flow.fixers.map((step) => step.id),
    ["resolve-conflicts", "fix-checks"],
  );
});

let minute = 0;
const factorySays = (
  note: Note,
  where: Message["where"] = "card",
): Message => ({
  author: "factory",
  body: markComment("…", note),
  at: `2026-12-08T10:${String(minute++).padStart(2, "0")}:00Z`,
  where,
});
const ownerSays = (
  body: string,
  where: Message["where"] = "card",
): Message => ({
  author: "owner",
  body,
  at: `2026-12-08T10:${String(minute++).padStart(2, "0")}:00Z`,
  where,
});

const card = (thread: Message[]) => ({ thread });

test("only Resolve since review: the card catches up", () => {
  const thread = [factorySays("started"), factorySays("review-ready")];
  assert.equal(
    onlyCatchesUp(card([...thread, ownerSays(RESOLVE_ASK)]), [RESOLVE_ASK]),
    true,
  );
  // Taken again after a restart: its own notes don't change that.
  assert.equal(
    onlyCatchesUp(
      card([...thread, ownerSays(RESOLVE_ASK), factorySays("started")]),
      [RESOLVE_ASK],
    ),
    true,
  );
});

test("merge on green sent it back: the card catches up", () => {
  assert.equal(
    onlyCatchesUp(
      card([factorySays("review-ready"), factorySays("merge-again")]),
      [RESOLVE_ASK],
    ),
    true,
  );
});

test("any other word from the owner walks the whole line", () => {
  const ready = factorySays("review-ready");
  assert.equal(
    onlyCatchesUp(
      card([ready, ownerSays(RESOLVE_ASK), ownerSays("Make the button blue.")]),
      [RESOLVE_ASK],
    ),
    false,
  );
  // Never handed over, or moved back with nothing said: built as usual.
  assert.equal(
    onlyCatchesUp(card([factorySays("started"), ownerSays(RESOLVE_ASK)]), [
      RESOLVE_ASK,
    ]),
    false,
  );
  assert.equal(onlyCatchesUp(card([ready]), [RESOLVE_ASK]), false);
});

test("Resolve on a card in Review: main brought in, the checks, the same pull request", async () => {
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
  const { claude, prompts } = pretendClaude((options) => {
    if (isBuild(options.prompt))
      writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    return "Done.\nSTATUS: done";
  });
  const { work, prs, runs } = setUp(kept, claude, copy, []);
  work.switch("build", true);
  await settled(work);
  const card2 = kept.get(2);
  assert.equal(card2?.stage, "review");
  const turns = prompts.length;

  card2.comments.push({
    author: "owner",
    body: RESOLVE_ASK,
    at: now(),
    where: "card",
  });
  card2.stage = "todo";
  await work.refresh();
  await settled(work);

  assert.equal(kept.get(2)?.stage, "review");
  const last = readRuns(runs)
    .filter((one) => one.card === 2)
    .at(-1);
  assert.deepEqual(
    last?.steps.map((one) => one.step),
    [
      "take",
      "sync",
      "checks",
      // Walked, and passed by: the product was not changed.
      "check-feature",
      "pull-request",
      "proven",
    ],
  );
  // No agent turn: main went in by itself, nothing was built again.
  assert.equal(prompts.length, turns);
  assert.equal(prs.made.length, 1);
  assert.match(
    prs.made[0]?.thread.at(-1)?.body ?? "",
    /Brought in the newest main/,
  );
  work.stop();
});
