import assert from "node:assert/strict";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { shellWithin } from "../src/extensions/factory/builder/shell.ts";

// A check that runs past its time is stopped with all it started and ends
// red. Killing only the shell once left `npm` and its test runner running,
// holding the output open: the check never ended and the card hung in
// "checks" for hours.

const folder = mkdtempSync(join(tmpdir(), "check-time-limit-"));
const marker = join(folder, "still-running");

test(
  "a check past its time ends red, and what it started is stopped too",
  { skip: process.platform === "win32" },
  async () => {
    // A grandchild that keeps the output open and would write a file later.
    const command = `sh -c 'sleep 3; touch ${marker}' & wait`;
    const started = Date.now();
    const result = await shellWithin(300)(folder, command);
    assert.equal(result.ok, false);
    assert.match(result.output, /Stopped after 0\.3 seconds\./);
    assert.ok(Date.now() - started < 2500, "the check ends near its limit");
    await new Promise((resolve) => setTimeout(resolve, 3500));
    assert.equal(existsSync(marker), false, "the grandchild was stopped");
  },
);

test("a check within its time passes with its output", async () => {
  const result = await shellWithin(5000)(folder, "echo fine");
  assert.equal(result.ok, true);
  assert.match(result.output, /fine/);
});
