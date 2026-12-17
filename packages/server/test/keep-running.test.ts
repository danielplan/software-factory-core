import assert from "node:assert/strict";
import { test } from "node:test";

import { keepRunning } from "../src/keep-running.ts";

test("an error nobody caught is said, and the process goes on", () => {
  const lines: string[] = [];
  const before = process.listenerCount("uncaughtException");
  keepRunning((line) => lines.push(line));
  assert.equal(process.listenerCount("uncaughtException"), before + 1);
  const added = process.listeners("uncaughtException").at(-1);
  const rejected = process.listeners("unhandledRejection").at(-1);
  assert.ok(added && rejected);
  added(new Error("boom"), "uncaughtException");
  assert.match(
    lines.join("\n"),
    /Kept running after an error nobody caught: .*boom/s,
  );
  process.off("uncaughtException", added);
  process.off("unhandledRejection", rejected);
});
