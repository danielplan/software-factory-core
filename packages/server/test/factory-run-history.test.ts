import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  BuildRun,
  readRuns,
  recordRunResponse,
} from "../src/extensions/factory/builder/build-runs.ts";
import { buildHistory } from "../src/extensions/factory/builder/run-history.ts";

test("history preserves legacy runs, links retry and recovery, and redacts diagnostic text", () => {
  const now = new Date("2026-12-20");
  const file = join(mkdtempSync(join(tmpdir(), "history-")), "runs.json");
  writeFileSync(
    file,
    JSON.stringify({
      runs: [
        {
          card: 672,
          started: "2026-12-18T00:00:00.000Z",
          ended: null,
          steps: [
            {
              step: "check-feature",
              outcome: "stopped",
              at: "2026-12-18T00:00:00.000Z",
              note: "No restart control",
            },
          ],
        },
      ],
    }),
  );
  const first = new BuildRun(file, 755, () => now, "build-3");
  const other = new BuildRun(file, 758, () => now, "build-2");
  first.begin("implement");
  other.begin("implement");
  first.end(
    "stopped",
    "Gortex could not connect: API_TOKEN=private-value",
    "environment",
  );
  other.end("stopped", "No browser", "environment");
  first.finish();
  other.finish();
  recordRunResponse(file, 755, "retry-requested", now);
  const retry = new BuildRun(
    file,
    755,
    () => new Date(now.getTime() + 1000),
    "build-2",
  );
  retry.begin("implement");
  retry.end("passed", null);
  retry.finish();
  const runs = readRuns(file);
  const problems = buildHistory(
    runs,
    new URLSearchParams({ reason: "environment" }),
    now,
  );
  assert.deepEqual(problems.reasons, [
    { reason: "environment", runs: 2, cards: 2 },
  ]);
  assert.ok(!JSON.stringify(problems).includes("private-value"));
  const history = buildHistory(
    runs,
    new URLSearchParams({ card: "755", limit: "1" }),
    now,
  );
  assert.equal(history.count, 2);
  assert.deepEqual(history.runs[0]?.recovered, ["implement"]);
  assert.equal(history.runs[0].resumedBy, "retry-requested");
  assert.equal(history.runs[0].retryOf, runs[1]?.id);
  const legacy = buildHistory(
    runs,
    new URLSearchParams({ reason: "unknown" }),
    now,
  );
  assert.equal(legacy.runs[0]?.card, 672);
});
