import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { installingIn } from "../src/running-in.ts";

// Packages are never cloned from a folder while something installs in it:
// the computer says where an installing program (npm ci, pnpm add …) runs.

test("a program installing packages is found in its folder; others are not", async () => {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "installing-")));
  const other = realpathSync(mkdtempSync(join(tmpdir(), "serving-")));
  // Each waits on its own (the words after `-e …` are what `ps` shows).
  const wait = "setTimeout(() => {}, 20000)";
  const installing = spawn(process.execPath, ["-e", wait, "npm", "ci"], {
    cwd: folder,
  });
  const serving = spawn(process.execPath, ["-e", wait, "npm", "run", "dev"], {
    cwd: other,
  });
  try {
    const found = await installingIn();
    assert.ok(found.includes(folder), found.join("\n"));
    assert.equal(found.includes(other), false);
  } finally {
    installing.kill();
    serving.kill();
  }
});
