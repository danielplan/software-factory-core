import assert from "node:assert/strict";
import { test } from "node:test";

import type { FlowStep, FlowView } from "../src/api/schemas/flow.ts";
import {
  asksOwner,
  flowLayout,
  FROM_TODO,
  narrowed,
  marksOf,
  outcomesOf,
  TO_DONE,
  TO_REVIEW,
} from "../src/extensions/factory/flow-layout.ts";

const step = (id: string, more: Partial<FlowStep> = {}): FlowStep => ({
  id,
  name: id.toUpperCase(),
  about: "",
  phase: "build",
  who: "agent",
  icon: "code",
  by: "factory",
  skill: null,
  does: [],
  limit: null,
  fail: null,
  fixes: null,
  asksWhen: null,
  ends: [],
  replaces: null,
  page: null,
  code: [],
  ...more,
});

const VIEW: FlowView = {
  line: [
    step("take", { phase: "prepare", who: "runner" }),
    step("implement", {
      fail: { when: "blocked", back: null, rounds: null, then: null },
    }),
    step("checks", { phase: "verify", who: "runner" }),
    step("persona", {
      phase: "test",
      by: "testing",
      fail: { when: "bug", back: "implement", rounds: 2, then: null },
    }),
  ],
  lines: [],
  fixers: [
    step("fix", {
      phase: "verify",
      fixes: { step: "checks", when: "red", rounds: 3 },
      fail: { when: "still red", back: null, rounds: null, then: null },
    }),
    step("lost", { fixes: { step: "gone", when: "x", rounds: 1 } }),
  ],
};

test("the line runs left to right from To do to Review, fixers under their step", () => {
  const { spots } = flowLayout(VIEW);
  const at = (id: string) => spots.find((spot) => spot.id === id);
  assert.deepEqual(
    spots.filter((spot) => spot.y === 0).map((spot) => spot.id),
    [FROM_TODO, "take", "implement", "checks", "persona", TO_REVIEW],
  );
  const xs = spots.filter((spot) => spot.y === 0).map((spot) => spot.x);
  assert.deepEqual(
    xs,
    [...xs].sort((a, b) => a - b),
  );
  assert.equal(at("fix")?.x, at("checks")?.x);
  assert.ok((at("fix")?.y ?? 0) > 0);
  assert.equal(at("lost"), undefined);
});

test("each phase spans its steps, with room between phases", () => {
  const { phases, spots } = flowLayout(VIEW);
  assert.deepEqual(
    phases.map((span) => span.phase),
    ["prepare", "build", "verify", "test"],
  );
  const take = spots.find((spot) => spot.id === "take");
  assert.equal(phases[0]?.from, take?.x);
  assert.ok((phases[1]?.from ?? 0) > (phases[0]?.to ?? 0));
});

test("the arrows: along the line, to a fixer and back, and back over the top", () => {
  const { links } = flowLayout(VIEW);
  const of = (from: string, to: string) =>
    links.find((link) => link.from === from && link.to === to);
  assert.equal(of(FROM_TODO, "take")?.fail, false);
  assert.equal(of("persona", TO_REVIEW)?.out, "r");
  assert.deepEqual(
    [of("checks", "fix")?.label, of("checks", "fix")?.fail],
    [{ when: "red", rounds: 3, then: null }, true],
  );
  assert.equal(of("fix", "checks")?.fail, false);
  const back = of("persona", "implement");
  assert.deepEqual(
    [back?.out, back?.into, back?.label],
    ["t", "t", { when: "bug", rounds: 2, then: null }],
  );
  assert.ok((back?.offset ?? 0) > 0);
});

test("a step with a failure can stop and ask; where each failure goes", () => {
  const [take, implement, checks, persona] = VIEW.line;
  assert.equal(asksOwner(take as FlowStep), false);
  assert.equal(asksOwner(implement as FlowStep), true);
  assert.deepEqual(outcomesOf(checks as FlowStep, VIEW), [
    { when: "red", to: "FIX", rounds: 3 },
  ]);
  assert.deepEqual(outcomesOf(persona as FlowStep, VIEW), [
    { when: "bug", to: "IMPLEMENT", rounds: 2 },
  ]);
  assert.deepEqual(outcomesOf(implement as FlowStep, VIEW), [
    { when: "blocked", to: null, rounds: null },
  ]);
  // A step that also asks the owner on a second outcome says both.
  const two = step("two", {
    fail: { when: "broken", back: "implement", rounds: 2, then: null },
    asksWhen: "couldn't test",
  });
  assert.deepEqual(outcomesOf(two, VIEW), [
    { when: "broken", to: "IMPLEMENT", rounds: 2 },
    { when: "couldn't test", to: null, rounds: null },
  ]);
  assert.equal(asksOwner(step("only", { asksWhen: "x" })), true);
  // A failure that ends in a column once the rounds are used up asks nothing.
  const merge = { when: "main moved", back: "checks", rounds: 3 };
  assert.equal(
    asksOwner(step("merge", { fail: { ...merge, then: "review" } })),
    false,
  );
});

test("a team's line leaves out its steps and their fixers", () => {
  const line = {
    id: "short",
    name: "Short",
    about: "Small changes.",
    label: "line: short",
    leaveOut: ["persona", "checks"],
  };
  const view = narrowed(VIEW, line);
  assert.deepEqual(
    view.line.map((step) => step.id),
    ["take", "implement"],
  );
  // The fixer of a step left out goes with it; others stay.
  assert.deepEqual(
    view.fixers.map((step) => step.id),
    ["lost"],
  );
  assert.equal(narrowed(VIEW, null), VIEW);
});

test("a card's run marks each step by how it last went, and its failures", () => {
  const run = (step: string, outcome: "now" | "passed" | "failed") => ({
    step,
    outcome,
    at: "",
    note: outcome === "failed" ? "red" : null,
  });
  const marks = marksOf([
    run("checks", "failed"),
    run("fix", "passed"),
    run("checks", "passed"),
    run("persona", "now"),
  ]);
  assert.deepEqual(marks.checks, { outcome: "passed", fails: 1, note: "red" });
  assert.deepEqual(marks.persona, { outcome: "now", fails: 0, note: null });
});

// The end of the core's line: a decision, Merge, and the two places a card
// ends.
const END: FlowView = {
  line: [
    step("take", {
      who: "runner",
      ends: [{ when: "already merged", to: "done" }],
    }),
    step("checks", { who: "runner" }),
    step("proven", {
      who: "runner",
      icon: "decision",
      ends: [{ when: "no", to: "review" }],
    }),
    step("merge", {
      who: "runner",
      fail: { when: "main moved", back: "checks", rounds: 3, then: "review" },
      ends: [
        { when: "merged", to: "done" },
        { when: "not merged", to: "review" },
      ],
    }),
  ],
  lines: [],
  fixers: [],
};

test("a card ends in Done at the row's end, or in Review under the decision", () => {
  const { spots, links } = flowLayout(END);
  assert.equal(spots.at(-1)?.id, TO_REVIEW);
  const review = spots.find((spot) => spot.id === TO_REVIEW);
  assert.equal(review?.x, spots.find((spot) => spot.id === "proven")?.x);
  assert.ok((review?.y ?? 0) > 0);
  const of = (from: string, to: string) =>
    links.find((link) => link.from === from && link.to === to)?.label?.when;
  assert.equal(of("proven", "merge"), "yes");
  assert.equal(of("proven", TO_REVIEW), "no");
  assert.equal(of("merge", TO_DONE), "merged");
  assert.equal(of("merge", TO_REVIEW), "not merged");
  assert.equal(of("merge", "checks"), "main moved");
  // An early ending in Done is said under the step.
  assert.deepEqual(spots.find((spot) => spot.id === "take")?.early, [
    "already merged",
  ]);
});

test("with Auto-merge off, every card goes to Review but the owner's Merge", () => {
  const { links } = flowLayout(END, false);
  const of = (from: string, to: string) =>
    links.find((link) => link.from === from && link.to === to)?.label?.when;
  assert.equal(of("proven", "merge"), "only your Merge");
  assert.equal(of("proven", TO_REVIEW), "every other card");
});
