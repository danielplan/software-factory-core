import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  programsIn,
  stopLeftovers,
} from "../src/extensions/factory/builder/leftovers.ts";

// What a turn left running in its copy is stopped by the factory; another
// copy's servers are never touched. The agent had only a kill by program
// name, which reaches every copy and was refused.

test("the programs inside a copy are found by their folder, not a neighbour's", () => {
  const lsof = [
    "p101",
    "fcwd",
    "n/copies/build",
    "p102",
    "fcwd",
    "n/copies/build/apps/web",
    "p103",
    "fcwd",
    "n/copies/build-2",
    "p104",
    "fcwd",
    "n/projects/coval",
    "p105",
    "fcwd",
    "n/copies/build",
  ].join("\n");
  assert.deepEqual(
    programsIn(lsof, "/copies/build", new Set([105])),
    [101, 102],
  );
});

const running = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

test(
  "a server left in the copy is stopped, one in another copy keeps running",
  { skip: process.platform === "win32" },
  async () => {
    const copies = realpathSync(mkdtempSync(join(tmpdir(), "copies-")));
    const mine = join(copies, "build");
    const other = join(copies, "build-2");
    mkdirSync(join(mine, "apps", "web"), { recursive: true });
    mkdirSync(other);
    const start = (cwd: string) =>
      spawn(process.execPath, ["-e", "setTimeout(() => {}, 60_000)"], {
        cwd,
        stdio: "ignore",
        detached: true,
      });
    const left = start(join(mine, "apps", "web"));
    const neighbour = start(other);
    try {
      await new Promise((resolve) => setTimeout(resolve, 300));
      assert.equal(await stopLeftovers(mine), 1);
      await new Promise((resolve) => setTimeout(resolve, 300));
      assert.equal(running(left.pid ?? 0), false);
      assert.equal(running(neighbour.pid ?? 0), true);
    } finally {
      left.kill("SIGKILL");
      neighbour.kill("SIGKILL");
    }
  },
);
