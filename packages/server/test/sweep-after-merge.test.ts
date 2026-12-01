import assert from "node:assert/strict";
import { test } from "node:test";

import {
  SWEEP_EVERY_MS,
  sweepingAfterMerges,
} from "../src/extensions/factory/builder/sweep.ts";
import { pretendPullRequests } from "./builder-stage.ts";

// The builder reads each card's pull request every minute (find); the
// finished copies are swept as it starts, as soon as one is seen merged,
// and otherwise at most once an hour.
test("finished copies are swept at the start, after a merge, and hourly", async () => {
  const prs = pretendPullRequests();
  await prs.pullRequests.open({
    branch: "factory/issue-1",
    base: "main",
    title: "Prices",
    body: "",
    draft: false,
  });
  let clock = 1_000;
  let sweeps = 0;
  const watched = sweepingAfterMerges(
    prs.pullRequests,
    () => {
      sweeps++;
      return Promise.resolve();
    },
    () => clock,
  );
  assert.equal(sweeps, 1, "the start sweeps");

  clock += 60_000;
  await watched.find("factory/issue-1");
  assert.equal(sweeps, 1, "nothing merged, within the hour: no sweep");

  Object.assign(prs.made[0]!, { state: "MERGED" });
  clock += 60_000;
  const found = await watched.find("factory/issue-1");
  assert.equal(found?.state, "MERGED", "the pull request is passed on");
  assert.equal(sweeps, 2, "a pull request seen merged sweeps at once");

  clock += 60_000;
  await watched.find("factory/issue-1");
  assert.equal(sweeps, 2, "the same merge sweeps once");

  clock += SWEEP_EVERY_MS;
  await watched.find("factory/issue-1");
  assert.equal(sweeps, 3, "an hour later a look sweeps again");
});

test("a sweep that fails is let go, never thrown at the builder", async () => {
  const prs = pretendPullRequests();
  let tries = 0;
  sweepingAfterMerges(prs.pullRequests, () => {
    tries++;
    return Promise.reject(new Error("git is busy"));
  });
  await new Promise((done) => setTimeout(done, 10));
  assert.equal(tries, 1);
});
