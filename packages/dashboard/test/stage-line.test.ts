import assert from "node:assert/strict";
import { test } from "node:test";

import type { BuildSign } from "../src/api/schemas/build-sign.ts";
import type { FlowStep, FlowView, StepRun } from "../src/api/schemas/flow.ts";
import { lineOf, stageOf } from "../src/extensions/factory/stage-line.ts";

// The stage line of a card in Building: the steps of the line the card runs
// on, in order, each done, the one it is on, or still to come.

const step = (
  id: string,
  name: string,
  over: Partial<FlowStep> = {},
): FlowStep => ({
  id,
  name,
  about: `${name} does its work. More words follow.`,
  phase: "build",
  who: "agent",
  icon: "code",
  by: "factory",
  skill: null,
  does: [],
  limit: null,
  fail: null,
  asksWhen: null,
  fixes: null,
  replaces: null,
  ...over,
});

const FLOW: FlowView = {
  line: [
    step("take", "Take the card"),
    step("implement", "Implement"),
    step("refactor", "Refactor"),
    step("check-feature", "Check the feature"),
    step("checks", "Run the checks"),
  ],
  fixers: [
    step("fix-checks", "Fix the checks", {
      fixes: { step: "checks", when: "red", rounds: 3 },
    }),
  ],
  lines: [
    {
      id: "quick",
      name: "Quick fixes",
      about: "",
      label: "quick",
      leaveOut: ["refactor", "check-feature"],
    },
  ],
};

const sign = (over: Partial<BuildSign> = {}): BuildSign => ({
  state: "building",
  step: null,
  session: null,
  until: null,
  reason: null,
  here: true,
  computer: null,
  account: null,
  since: null,
  last: null,
  ...over,
});

const marks = (stage: ReturnType<typeof stageOf>) =>
  stage.steps.map((one) => `${one.id}:${one.mark}`).join(" ");

const run = (...steps: [string, StepRun["outcome"]][]): StepRun[] =>
  steps.map(([id, outcome]) => ({ step: id, outcome, at: "", note: null }));

test("the first step: it is lit, the rest are to come", () => {
  const stage = stageOf(FLOW, null, sign({ step: "Take the card" }), []);
  assert.equal(
    marks(stage),
    "take:current implement:next refactor:next check-feature:next checks:next",
  );
  assert.equal(stage.now?.name, "Take the card");
});

test("a middle step: the ones before are done, the ones after to come", () => {
  const stage = stageOf(FLOW, null, sign({ step: "Refactor" }), []);
  assert.equal(
    marks(stage),
    "take:done implement:done refactor:current check-feature:next checks:next",
  );
  assert.equal(stage.now?.id, "refactor");
});

test("the last step: all before are done", () => {
  const stage = stageOf(FLOW, null, sign({ step: "Run the checks" }), []);
  assert.equal(
    marks(stage),
    "take:done implement:done refactor:done check-feature:done checks:current",
  );
});

test("before the first step begins nothing is lit", () => {
  const stage = stageOf(FLOW, null, sign(), []);
  assert.ok(stage.steps.every((one) => one.mark === "next"));
  assert.equal(stage.now, null);
});

test("a step the card went back to is the current one again, the rest to come", () => {
  // The feature check sent it back to implementing.
  const stage = stageOf(
    FLOW,
    null,
    sign({ step: "Implement" }),
    run(
      ["take", "passed"],
      ["implement", "passed"],
      ["refactor", "passed"],
      ["check-feature", "failed"],
      ["implement", "now"],
    ),
  );
  assert.equal(
    marks(stage),
    "take:done implement:current refactor:next check-feature:next checks:next",
  );
});

test("a line with steps left out shows only the steps it runs", () => {
  const quick = lineOf(FLOW, "Quick fixes");
  assert.equal(quick?.label, "quick");
  const stage = stageOf(FLOW, quick, sign({ step: "Run the checks" }), []);
  assert.equal(marks(stage), "take:done implement:done checks:current");
  assert.equal(lineOf(FLOW, "Unknown line"), null);
  assert.equal(lineOf(FLOW, null), null);
});

test("a team's own step is on the line under its own name", () => {
  const own: FlowView = {
    ...FLOW,
    line: [
      ...FLOW.line.slice(0, 3),
      step("legal-review", "Legal review", { by: "legal" }),
      ...FLOW.line.slice(3),
    ],
  };
  const stage = stageOf(own, null, sign({ step: "Legal review" }), []);
  assert.equal(
    marks(stage),
    "take:done implement:done refactor:done legal-review:current check-feature:next checks:next",
  );
  assert.equal(stage.now?.name, "Legal review");
});

test("a fixer lights the step it fixes, under its own name", () => {
  const stage = stageOf(FLOW, null, sign({ step: "Fix the checks" }), []);
  assert.equal(
    marks(stage),
    "take:done implement:done refactor:done check-feature:done checks:current",
  );
  assert.ok(stage.now);
  assert.equal(stage.now.id, "fix-checks");
  assert.equal(stage.now.name, "Fix the checks");
});

test("a step the line does not know is named but lights nothing", () => {
  const stage = stageOf(FLOW, null, sign({ step: "Something new" }), []);
  assert.ok(stage.steps.every((one) => one.mark === "next"));
  assert.deepEqual(stage.now, { id: null, name: "Something new", about: null });
});

test("a card that is not building is lit where its run stopped", () => {
  for (const state of ["asks", "paused", "stuck", "held"] as const) {
    const stage = stageOf(
      FLOW,
      null,
      sign({ state }),
      run(["take", "passed"], ["implement", "passed"], ["refactor", "stopped"]),
    );
    assert.equal(
      marks(stage),
      "take:done implement:done refactor:current check-feature:next checks:next",
      state,
    );
    assert.equal(stage.now?.name, "Refactor");
  }
});

test("a card that is not building and has no run shows the line with nothing lit", () => {
  const stage = stageOf(FLOW, null, sign({ state: "stuck" }), []);
  assert.ok(stage.steps.every((one) => one.mark === "next"));
  assert.equal(stage.now, null);
});
