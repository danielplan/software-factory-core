import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { runAgentEvals } from "../src/evals/runner.ts";
import { checkerProduct, ROW } from "../src/evals/checker-product.ts";

test("eval trials isolate state and distinguish failures from unavailable trials", async () => {
  const directories: string[] = [];
  const results = await runAgentEvals({
    provider: "codex",
    model: "fixture-model",
    trials: 3,
    cases: [
      {
        id: "sample",
        expected: "the setting persists",
        async run({ directory, trial }) {
          directories.push(directory);
          const setting = join(directory, "setting");
          assert.equal(existsSync(setting), false);
          await writeFile(setting, "enabled");
          if (trial === 3) throw new Error("backend failed");
          return {
            passed: trial === 1,
            observed: trial === 1 ? ["setting persisted"] : ["setting reset"],
          };
        },
      },
    ],
  });
  assert.deepEqual(
    results.map(({ status, observed }) => [status, observed]),
    [
      ["pass", ["setting persisted"]],
      ["fail", ["setting reset"]],
      ["unavailable", ["Trial could not run"]],
    ],
  );
  assert.equal(new Set(directories).size, 3);
  assert.ok(directories.every((directory) => !existsSync(directory)));
  assert.ok(
    results.every(
      (result) =>
        result.provider === "codex" &&
        result.model === "fixture-model" &&
        result.expected === "the setting persists" &&
        result.durationMs >= 0,
    ),
  );
});

test("checker product isolates variants and records actual page traffic", async () => {
  const empty = await checkerProduct("empty");
  const content = await checkerProduct("content");
  const navigation = await checkerProduct("navigation");
  const persisted = await checkerProduct("persist");
  const reset = await checkerProduct("reset");
  try {
    assert.doesNotMatch(await (await fetch(empty.url)).text(), new RegExp(ROW));
    assert.match(await (await fetch(content.url)).text(), new RegExp(ROW));
    await assert.rejects(fetch(navigation.url), TypeError);
    assert.ok(navigation.visits.includes("unreachable"));
    assert.match(await (await fetch(reset.url)).text(), /if \(false\)/);
    assert.match(await (await fetch(persisted.url)).text(), /if \(true\)/);
    await fetch(new URL("changed", persisted.url), { method: "POST" });
    await fetch(persisted.url);
    assert.deepEqual(persisted.visits, ["page", "enabled", "page"]);
    assert.deepEqual(reset.visits, ["page"]);
  } finally {
    await Promise.all([
      empty.close(),
      content.close(),
      navigation.close(),
      persisted.close(),
      reset.close(),
    ]);
  }
});
