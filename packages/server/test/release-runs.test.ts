import assert from "node:assert/strict";
import { test } from "node:test";

import { githubRuns } from "../src/extensions/github/release-runs.ts";
import type { Cli } from "../src/github-cli.ts";

// The workflows a release started on GitHub: found by themselves, each
// running, done or failed with why, and run again.

type Run = {
  id: number;
  workflow: number;
  name: string;
  status: string;
  conclusion: string | null;
  event?: string;
  branch?: string;
};

function github(runs: Run[], options: { push?: boolean } = {}) {
  const asked: string[][] = [];
  const said = (out: string) => Promise.resolve({ code: 0, out, err: "" });
  const cli: Cli = {
    run: (args) => {
      asked.push(args);
      const path = args[1] ?? "";
      if (path.includes("/commits/")) return said("sha-v1\n");
      if (path.includes("/actions/runs?"))
        return said(
          JSON.stringify({
            workflow_runs: runs.map((run) => ({
              id: run.id,
              workflow_id: run.workflow,
              name: run.name,
              event: run.event ?? "release",
              head_branch: run.branch ?? "v1.0.0",
              status: run.status,
              conclusion: run.conclusion,
              html_url: `https://github.com/a/b/actions/runs/${String(run.id)}`,
            })),
          }),
        );
      if (path.endsWith("/jobs"))
        return said(
          JSON.stringify({
            jobs: [
              { id: 7, conclusion: "success" },
              { id: 8, conclusion: "failure" },
            ],
          }),
        );
      if (path.endsWith("/logs"))
        return said("2026-12-26T10:00:00.000Z upload: no space left\n");
      if (path.endsWith("rerun-failed-jobs")) return said("");
      return said(`${String(options.push ?? true)}\n`);
    },
    start: () => ({ answer: () => undefined, done: Promise.resolve(0) }),
  };
  return {
    ...githubRuns(cli, "acme/shop", () => Promise.resolve("main")),
    asked,
  };
}

const run = (id: number, more: Partial<Run> = {}): Run => ({
  id,
  workflow: id,
  name: `Workflow ${String(id)}`,
  status: "completed",
  conclusion: "success",
  ...more,
});

test("two workflows of a release, one running and one failed, each under its name", async () => {
  const { runs } = github([
    run(1, { status: "in_progress", conclusion: null }),
    run(2, { conclusion: "failure", event: "push" }),
  ]);
  const found = await runs("v1.0.0");
  assert.deepEqual(
    found.map((one) => [one.name, one.state, one.said]),
    [
      ["Workflow 1", "running", null],
      ["Workflow 2", "failed", "upload: no space left"],
    ],
  );
  assert.equal(found[1]?.again, true);
});

test("a run of another tag, another event or one skipped is no step", async () => {
  const { runs } = github([
    run(1, { branch: "main", event: "push" }),
    run(2, { event: "workflow_dispatch" }),
    run(3, { conclusion: "skipped" }),
  ]);
  assert.deepEqual(await runs("v1.0.0"), []);
});

test("the newest run of a workflow counts, and done only when it succeeded", async () => {
  const { runs } = github([
    run(1, { workflow: 5, conclusion: "failure" }),
    run(2, { workflow: 5 }),
    run(3, { conclusion: "cancelled" }),
  ]);
  assert.deepEqual(
    (await runs("v1.0.0")).map((one) => [one.id, one.state]),
    [
      [2, "done"],
      [3, "failed"],
    ],
  );
});

test("a sign-in that may not write cannot run it again; running again asks for the failed jobs", async () => {
  const { runs, runAgain, asked } = github(
    [run(4, { conclusion: "failure" })],
    { push: false },
  );
  assert.equal((await runs("v1.0.0"))[0]?.again, false);
  await runAgain(4);
  assert.ok(
    asked.some((args) => args[1]?.endsWith("actions/runs/4/rerun-failed-jobs")),
  );
});
