import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { runAgentEvals } from "../src/evals/runner.ts";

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
