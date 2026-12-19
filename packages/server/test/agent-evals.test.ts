import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";

import type { Claude } from "@software-factory/core";
import { featureFixture } from "../bin/agent-evals/feature-fixture.ts";
import { runEvals, type EvalCase } from "../bin/agent-evals/runner.ts";

async function collect<T>(input: AsyncIterable<T>): Promise<T[]> {
  const values: T[] = [];
  for await (const value of input) values.push(value);
  return values;
}

test("agent eval trials use fresh copies and report observed failures", async () => {
  const paths = new Set<string>();
  const agent: Claude = {
    run(options) {
      paths.add(options.cwd);
      return Promise.resolve({ ok: true, text: "STATUS: done" });
    },
  };
  const failed: EvalCase = {
    id: "wrong-status",
    expected: "STATUS: blocked",
    async run(trial) {
      const observed = await trial.run("Check the fixture");
      return { pass: observed === "STATUS: blocked", observed };
    },
  };
  const results = await collect(
    runEvals([failed], agent, {
      provider: "codex",
      model: "fixture-model",
      repeat: 2,
    }),
  );
  assert.deepEqual(
    results.map(({ status, observed }) => [status, observed]),
    [
      ["fail", "STATUS: done"],
      ["fail", "STATUS: done"],
    ],
  );
  assert.equal(results[0]?.model, "fixture-model");
  assert.equal(paths.size, 2);
  assert.ok([...paths].every((path) => !existsSync(path)));
});

test("provider failures are unavailable, and a new trial still runs", async () => {
  const paths: string[] = [];
  const agent: Claude = {
    run(options) {
      paths.push(options.cwd);
      return Promise.resolve(
        paths.length === 1
          ? { ok: false, text: "", error: "provider disconnected" }
          : { ok: true, text: "fixture observed" },
      );
    },
  };
  const sample: EvalCase = {
    id: "check",
    expected: "fixture observed",
    async run(trial) {
      const observed = await trial.run("Check the fixture");
      return { pass: observed === "fixture observed", observed };
    },
  };
  const results = await collect(
    runEvals([sample], agent, { provider: "claude", repeat: 2 }),
  );
  assert.deepEqual(
    results.map(({ status }) => status),
    ["unavailable", "pass"],
  );
  assert.equal(results[0]?.observed, "provider disconnected");
  assert.ok(paths.every((path) => !existsSync(path)));
});

test("save and reopen distinguishes the persistence fixture from its regression", async () => {
  for (const [variant, value] of [
    ["saved", "Harper"],
    ["lost", "Robin"],
  ] as const) {
    const fixture = await featureFixture(variant);
    try {
      const saved = await fetch(new URL("save", fixture.address), {
        method: "POST",
        body: new URLSearchParams({ name: "Harper" }),
      });
      assert.match(await saved.text(), /Settings saved/);
      const reopened = await fetch(fixture.address);
      assert.match(await reopened.text(), new RegExp(`value="${value}"`));
      assert.equal(fixture.observed.saves, 1);
      assert.equal(fixture.observed.openedAfterSave, 1);
    } finally {
      await fixture.close();
    }
  }
});
