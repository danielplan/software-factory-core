import assert from "node:assert/strict";
import { test } from "node:test";

import { run } from "../src/processes.ts";

// A tool that exits before it reads what it was given (git asking for
// nothing on its input, lsof under load) must not crash the caller: its
// exit code decides.

test("a tool that exits without reading its input still answers", async () => {
  const input = "x".repeat(4 * 1024 * 1024);
  for (let i = 0; i < 5; i++) {
    const out = await run(
      process.execPath,
      ["-e", "process.stdout.write('ok')"],
      {
        input,
      },
    );
    assert.equal(out, "ok");
  }
});

test("a tool that fails is still a failure", async () => {
  await assert.rejects(
    run(process.execPath, ["-e", "process.exit(3)"], { input: "x" }),
    /failed/,
  );
});

// On Windows npm is npm.cmd, which a plain spawn of "npm" cannot find
// (ENOENT): it runs through this computer's Node on every system.
test("npm runs on every system", async () => {
  const out = await run("npm", ["--version"]);
  assert.match(out.trim(), /^\d+\.\d+\.\d+/);
});
