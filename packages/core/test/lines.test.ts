import assert from "node:assert/strict";
import { test } from "node:test";

import {
  defineExtension,
  type FlowStepFile,
  lineLabel,
  lineOf,
  lineProblems,
  narrowFlow,
  orderFlow,
  readLines,
  type TeamLine,
} from "../src/index.ts";

// The team's own lines: each leaves out some agent steps of the default
// line, a card walks one by its label, and a line that would skip a
// runner step or a step another goes back to is refused.

const step = (id: string, more: Partial<FlowStepFile> = {}): FlowStepFile => ({
  id,
  name: id,
  about: `What ${id} does.`,
  phase: "build",
  who: "agent",
  icon: "code",
  ...more,
});

const FLOW = orderFlow([
  defineExtension({
    id: "factory",
    name: "Factory",
    about: "The board.",
    flow: [
      step("take", { who: "runner" }),
      step("implement"),
      step("refactor"),
      step("demo", { fail: { when: "broken", back: "implement", rounds: 1 } }),
      step("learn"),
      step("checks", { who: "runner" }),
      step("fix", { fixes: { step: "checks", when: "red", rounds: 3 } }),
      step("tidy", { fixes: { step: "refactor", when: "messy" } }),
      step("pull-request", { who: "runner" }),
    ],
  }),
]);

const line = (leaveOut: string[], id = "short"): TeamLine => ({
  id,
  name: "Short",
  about: "Small changes.",
  leaveOut,
});

const idsOf = (steps: { id: string }[]) => steps.map((one) => one.id);

test("a line leaves out its steps and the fixers of those steps", () => {
  const narrow = narrowFlow(FLOW, line(["refactor", "demo", "learn"]));
  assert.deepEqual(idsOf(narrow.line), [
    "take",
    "implement",
    "checks",
    "pull-request",
  ]);
  assert.deepEqual(idsOf(narrow.fixers), ["fix"]);
});

test("a card walks the line its label names", () => {
  const short = line(["refactor"]);
  assert.equal(lineLabel("short"), "line: short");
  assert.equal(lineOf(["type: bug", "line: short"], [short]), short);
  assert.equal(lineOf(["line: other"], [short]), null);
  assert.equal(lineOf([], [short]), null);
});

test("runner steps, unknown steps and steps gone back to stay", () => {
  assert.deepEqual(lineProblems(FLOW, line(["refactor", "demo"])), []);
  assert.match(lineProblems(FLOW, line(["checks"]))[0] ?? "", /runner/);
  assert.match(lineProblems(FLOW, line(["nope"]))[0] ?? "", /not a step/);
  assert.match(
    lineProblems(FLOW, line(["implement"]))[0] ?? "",
    /"demo" goes back to it/,
  );
  // Leaving out the step that goes back too is fine.
  assert.deepEqual(lineProblems(FLOW, line(["implement", "demo"])), []);
});

test("the file's lines: the right ones kept, the others said", () => {
  const read = readLines(
    {
      lines: [line(["refactor"]), line(["demo"]), line(["checks"], "unsafe")],
    },
    FLOW,
  );
  assert.deepEqual(idsOf(read.lines), ["short"]);
  assert.equal(read.problems.length, 2);
  assert.match(read.problems[0] ?? "", /Two lines/);

  const wrong = readLines({ lines: [{ id: "x" }] }, FLOW);
  assert.deepEqual(wrong.lines, []);
  assert.match(wrong.problems[0] ?? "", /not a list of lines/);
});
