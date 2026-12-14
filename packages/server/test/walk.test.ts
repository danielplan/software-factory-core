import assert from "node:assert/strict";
import { test } from "node:test";

import {
  defineExtension,
  type FlowStepFile,
  orderFlow,
} from "@software-factory/core";

import {
  type Outcome,
  walkLine,
} from "../src/extensions/factory/builder/walk.ts";

// The builder walks a card's line: on while steps pass, a fixer and the
// step again while it fails, back to an earlier step a few times, and it
// stops when a step asks or the rounds are used up.

const step = (id: string, more: Partial<FlowStepFile> = {}): FlowStepFile => ({
  id,
  name: id,
  about: id,
  phase: "build",
  who: "agent",
  icon: "code",
  ...more,
});

const LINE = orderFlow([
  defineExtension({
    id: "factory",
    name: "Factory",
    about: "x",
    flow: [
      step("take", { who: "runner" }),
      step("implement"),
      step("checks", { who: "runner" }),
      step("fix", { fixes: { step: "checks", when: "red", rounds: 2 } }),
      step("try", { fail: { when: "bug", back: "implement", rounds: 1 } }),
      step("pr", { who: "runner" }),
    ],
  }),
]);

// Runs the walk with each step's outcomes in turn (the last one repeats);
// what ran, in order, with the report it got.
async function walked(outcomes: Record<string, Outcome[]>) {
  const ran: string[] = [];
  const seen = new Map<string, number>();
  const result = await walkLine(LINE, (one, input) => {
    ran.push(input.report ? `${one.id}<${input.report}` : one.id);
    const n = seen.get(one.id) ?? 0;
    seen.set(one.id, n + 1);
    const list = outcomes[one.id] ?? [{ kind: "pass" }];
    return Promise.resolve(
      list[Math.min(n, list.length - 1)] ?? { kind: "pass" },
    );
  });
  return { ran, result };
}

test("every step passing walks the whole line", async () => {
  const { ran, result } = await walked({});
  assert.deepEqual(ran, ["take", "implement", "checks", "try", "pr"]);
  assert.deepEqual(result, { kind: "done" });
});

test("a failing step runs its fixer and is tried again, up to its rounds", async () => {
  const red: Outcome = { kind: "fail", report: "red" };
  const once = await walked({ checks: [red, { kind: "pass" }] });
  assert.deepEqual(once.ran, [
    "take",
    "implement",
    "checks",
    "fix<red",
    "checks",
    "try",
    "pr",
  ]);
  const always = await walked({ checks: [red] });
  assert.equal(always.result.kind, "failed");
  assert.deepEqual(
    always.ran.filter((id) => id.startsWith("fix")),
    ["fix<red", "fix<red"],
  );
});

test("a step that goes back sends its report to the earlier step, a few times", async () => {
  const bug: Outcome = { kind: "fail", report: "bug" };
  const once = await walked({ try: [bug, { kind: "pass" }] });
  assert.deepEqual(once.ran, [
    "take",
    "implement",
    "checks",
    "try",
    "implement<bug",
    "checks",
    "try",
    "pr",
  ]);
  const always = await walked({ try: [bug] });
  assert.ok(always.result.kind === "failed");
  assert.equal(always.result.step.id, "try");
  assert.equal(always.result.report, "bug");
});

test("a step that stops, or is left to a person, ends the walk there", async () => {
  const stop: Outcome = {
    kind: "stop",
    text: "Which colour?",
    note: "blocked",
  };
  const asked = await walked({ implement: [stop] });
  assert.deepEqual(asked.ran, ["take", "implement"]);
  assert.deepEqual(asked.result, stop);
  const left = await walked({ take: [{ kind: "left" }] });
  assert.deepEqual(left.result, { kind: "left" });
  const fixerStops = await walked({
    checks: [{ kind: "fail", report: "red" }],
    fix: [stop],
  });
  assert.deepEqual(fixerStops.result, stop);
});

test("a failure with no fixer and nowhere to go back stops the walk", async () => {
  const { result } = await walked({ pr: [{ kind: "fail", report: "no" }] });
  assert.equal(result.kind, "failed");
});

test("work sent back passes by a step that runs once on its way to the check again", async () => {
  const line = orderFlow([
    defineExtension({
      id: "factory",
      name: "Factory",
      about: "x",
      flow: [
        step("implement"),
        step("refactor", { once: true }),
        step("try", { fail: { when: "bug", back: "implement", rounds: 1 } }),
      ],
    }),
  ]);
  const ran: string[] = [];
  let tries = 0;
  const result = await walkLine(line, (one) => {
    ran.push(one.id);
    if (one.id !== "try") return Promise.resolve({ kind: "pass" });
    tries += 1;
    return Promise.resolve(
      tries === 1 ? { kind: "fail", report: "bug" } : { kind: "pass" },
    );
  });
  assert.deepEqual(ran, ["implement", "refactor", "try", "implement", "try"]);
  assert.deepEqual(result, { kind: "done" });
});

test("a walk resumed at a step does not run the agent's steps before it, and the check's sending work back still reaches Implement", async () => {
  const line = orderFlow([
    defineExtension({
      id: "factory",
      name: "Factory",
      about: "x",
      flow: [
        step("take", { who: "runner" }),
        step("implement"),
        step("refactor", { once: true }),
        step("try", { fail: { when: "bug", back: "implement", rounds: 1 } }),
      ],
    }),
  ]);
  const ran: string[] = [];
  let tries = 0;
  const result = await walkLine(
    line,
    (one) => {
      ran.push(one.id);
      if (one.id !== "try") return Promise.resolve({ kind: "pass" });
      tries += 1;
      return Promise.resolve(
        tries === 1 ? { kind: "fail", report: "bug" } : { kind: "pass" },
      );
    },
    "try",
  );
  // The runner's step runs again; Implement and Refactor did, before.
  assert.deepEqual(ran, ["take", "try", "implement", "try"]);
  assert.deepEqual(result, { kind: "done" });
});
