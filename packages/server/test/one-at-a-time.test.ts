import assert from "node:assert/strict";
import { test } from "node:test";

import { OneAtATime } from "../src/prototypes/one-at-a-time.ts";

const later = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

test("what is asked of one version waits for what came before", async () => {
  const lane = new OneAtATime();
  const seen: string[] = [];
  const start = lane.run("X-1/a", async () => {
    seen.push("start begins");
    await later(30);
    seen.push("start ends");
  });
  const stop = lane.run("X-1/a", () => {
    seen.push("stop");
    return Promise.resolve();
  });
  await Promise.all([start, stop]);
  assert.deepEqual(seen, ["start begins", "start ends", "stop"]);
});

test("a failed start does not hold back what comes after it", async () => {
  const lane = new OneAtATime();
  const failed = lane.run("X-1/a", () => Promise.reject(new Error("no")));
  const after = lane.run("X-1/a", () => Promise.resolve("went on"));
  await assert.rejects(failed, /no/);
  assert.equal(await after, "went on");
});

test("different versions do not wait for each other", async () => {
  const lane = new OneAtATime();
  const seen: string[] = [];
  const slow = lane.run("X-1/a", async () => {
    await later(40);
    seen.push("a");
  });
  const quick = lane.run("X-1/b", () => {
    seen.push("b");
    return Promise.resolve();
  });
  await Promise.all([slow, quick]);
  assert.deepEqual(seen, ["b", "a"]);
});
