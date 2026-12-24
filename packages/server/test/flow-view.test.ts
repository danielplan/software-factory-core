import assert from "node:assert/strict";
import { test } from "node:test";

import { extension as factory } from "../src/extensions/factory/index.ts";
import { extension as testing } from "../src/extensions/testing/index.ts";
import { type FlowView, flowView } from "../src/flow-view.ts";

function stepOf(view: FlowView, id: string) {
  const step = view.line.find((one) => one.id === id);
  assert.ok(step, `no step ${id}`);
  return step;
}

// The build line the Flow tab shows: Factory's own, with the feature check
// in the Test phase; Testing adds no step (personas are for feedback).

test("Factory's line goes from taking the card to the pull request", () => {
  const view = flowView([factory]);
  assert.deepEqual(
    view.line.map((step) => step.id),
    [
      "take",
      "sync",
      "check-main",
      "implement",
      "refactor",
      "check-feature",
      "record-learnings",
      "checks",
      "pull-request",
      "proven",
      "merge",
    ],
  );
  assert.deepEqual(
    view.fixers.map((step) => [step.id, step.fixes]),
    [
      ["resolve-conflicts", { step: "sync", when: "conflict", rounds: 2 }],
      ["fix-checks", { step: "checks", when: "red", rounds: 3 }],
    ],
  );
  const implement = stepOf(view, "implement");
  assert.equal(implement.who, "agent");
  assert.equal(implement.skill, "implement");
  assert.deepEqual(implement.fail, {
    when: "blocked",
    back: null,
    rounds: null,
    then: null,
  });
  const take = stepOf(view, "take");
  assert.equal(take.who, "runner");
  assert.equal(take.skill, null);
  assert.ok(take.does.length > 0);
});

test("the feature check goes back to implementing, and Testing adds no step", () => {
  const view = flowView([factory, testing]);
  const ids = view.line.map((step) => step.id);
  assert.deepEqual(
    ids,
    flowView([factory]).line.map((step) => step.id),
  );
  assert.ok(!ids.includes("persona-test"));
  const check = stepOf(view, "check-feature");
  assert.equal(check.by, "factory");
  assert.equal(check.skill, "check-feature");
  assert.equal(check.phase, "test");
  assert.deepEqual(check.fail, {
    when: "needs changes",
    back: "implement",
    rounds: 2,
    then: null,
  });
  // It also stops for the owner when it could not click the feature through.
  assert.equal(check.asksWhen, "the card is unclear");
  assert.equal(stepOf(view, "implement").asksWhen, null);
});
