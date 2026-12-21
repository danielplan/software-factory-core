import assert from "node:assert/strict";
import { spawn } from "node:child_process";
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

function fixture() {
  const now = new Date("2026-12-20T12:00:00Z");
  const file = join(mkdtempSync(join(tmpdir(), "history-")), "runs.json");
  let tick = 0;
  const clock = () => new Date(now.getTime() + 1000 * tick++);
  return { now, file, clock };
}

test("two stuck questions show different reasons, linked retries and which attempt recovered", () => {
  const { now, file, clock } = fixture();
  // #723: the restricted checker could not be launched.
  const a = new BuildRun(file, 723, clock, "build-1");
  a.begin("check-feature");
  a.end("stopped", "macOS refused to launch the checker", "environment");
  a.finish();
  // #672: the checker had no way to restart the isolated Kobble.
  const b = new BuildRun(file, 672, clock, "build-2");
  b.begin("check-feature");
  b.end("stopped", "No restart control", "proof-tooling");
  b.finish();
  const a2 = new BuildRun(file, 723, clock, "build-1");
  a2.begin("check-feature");
  a2.end("stopped", "macOS refused again", "environment");
  a2.finish();
  const a3 = new BuildRun(file, 723, clock, "build-3");
  a3.begin("check-feature");
  a3.end("passed", null);
  a3.finish();
  const history = buildHistory(readRuns(file), new URLSearchParams(), now, "p");
  assert.equal(history.project, "p");
  assert.deepEqual(history.reasons, [
    { reason: "environment", runs: 2, cards: 1 },
    { reason: "proof-tooling", runs: 1, cards: 1 },
  ]);
  const [last, second] = history.runs;
  assert.ok(last && second);
  assert.equal(last.attempt, 3);
  assert.equal(last.waitedFor, "environment");
  assert.equal(last.proceededBy, "capability-recovered");
  assert.deepEqual(last.recovered, ["check-feature"]);
  assert.equal(second.attempt, 2);
  assert.equal(second.proceededBy, "automatic-retry");
  assert.equal(second.retryOf, history.runs[3]?.id);
  const tooling = buildHistory(
    readRuns(file),
    new URLSearchParams({ reason: "proof-tooling" }),
    now,
  );
  assert.deepEqual(tooling.reasons, [
    { reason: "proof-tooling", runs: 1, cards: 1 },
  ]);
});

test("only a genuine owner decision is a question for the owner", () => {
  const { now, file, clock } = fixture();
  const ends = [
    [1, "stopped", "owner-decision"],
    [2, "stopped", "transient"],
    [3, "failed", "check-failed"],
  ] as const;
  for (const [card, outcome, reason] of ends) {
    const run = new BuildRun(file, card, clock);
    run.begin("implement");
    run.end(outcome, "note", reason);
    run.finish();
  }
  const history = buildHistory(readRuns(file), new URLSearchParams(), now);
  const waiting = history.runs.filter((run) =>
    run.steps.some((step) => step.reason === "owner-decision"),
  );
  assert.deepEqual(
    waiting.map((run) => run.card),
    [1],
  );
  const retry = new BuildRun(file, 2, clock);
  retry.begin("implement");
  retry.end("passed", null);
  retry.finish();
  const after = buildHistory(readRuns(file), new URLSearchParams(), now);
  assert.equal(after.runs[0]?.proceededBy, "pause-ended");
});

test("a retry says the attempt before it was interrupted", () => {
  const { now, file, clock } = fixture();
  new BuildRun(file, 810, clock).begin("implement");
  const retry = new BuildRun(file, 810, clock);
  retry.begin("implement");
  retry.end("passed", null);
  const history = buildHistory(readRuns(file), new URLSearchParams(), now);
  assert.equal(history.runs[0]?.waitedFor, "interrupted");
  assert.equal(history.runs[0].proceededBy, "automatic-retry");
});

test("old runs expire, a legacy run stays readable after a restart, and credentials stay out", () => {
  const { now, file, clock } = fixture();
  const old = new BuildRun(file, 9, () => new Date("2026-10-01T00:00:00Z"));
  old.begin("implement");
  old.end("passed", null);
  old.finish();
  const run = new BuildRun(file, 10, clock);
  run.begin("implement");
  run.end("failed", "pushed to https://user:hunter2@host/x", "failed");
  run.finish();
  const restarted = readRuns(file);
  const history = buildHistory(restarted, new URLSearchParams(), now);
  assert.deepEqual(
    history.runs.map((entry) => entry.card),
    [10],
  );
  assert.ok(!JSON.stringify(history).includes("hunter2"));
});

test("several processes writing at once keep every run", async () => {
  const file = join(mkdtempSync(join(tmpdir(), "history-")), "runs.json");
  const writer = join(import.meta.dirname, "run-writer.ts");
  const codes = await Promise.all(
    [0, 1000, 2000, 3000].map(
      (first) =>
        new Promise<number | null>((done) => {
          spawn(
            process.execPath,
            [
              "--experimental-strip-types",
              "--disable-warning=ExperimentalWarning",
              writer,
              file,
              String(first),
              "25",
            ],
            { stdio: "inherit" },
          ).on("close", done);
        }),
    ),
  );
  assert.deepEqual(codes, [0, 0, 0, 0]);
  assert.equal(readRuns(file).length, 100);
});
