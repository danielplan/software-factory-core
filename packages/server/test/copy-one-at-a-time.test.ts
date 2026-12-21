import assert from "node:assert/strict";
import { test } from "node:test";

import { oneAtATime } from "../src/one-at-a-time.ts";

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

test("work on one copy runs one after the other, on different copies side by side", async () => {
  const log: string[] = [];
  const job = (name: string, ms: number) => async () => {
    log.push(`${name} starts`);
    await pause(ms);
    log.push(`${name} ends`);
  };
  await Promise.all([
    oneAtATime("/copies/a", job("a1", 30)),
    oneAtATime("/copies/a", job("a2", 1)),
    oneAtATime("/copies/b", job("b1", 1)),
  ]);
  assert.ok(log.indexOf("a1 ends") < log.indexOf("a2 starts"));
  assert.ok(log.indexOf("b1 ends") < log.indexOf("a1 ends"));
});

test("a failure stops no one behind it and reaches only its own caller", async () => {
  const failing = oneAtATime("/copies/c", () =>
    Promise.reject(new Error("broke")),
  );
  const next = oneAtATime("/copies/c", () => Promise.resolve("fine"));
  await assert.rejects(failing, /broke/);
  assert.equal(await next, "fine");
});
