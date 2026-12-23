import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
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

test("the demo factories a copy makes beside it are its own, another copy's are not", () => {
  const folders = [
    "build-demo",
    "build-demo-server/factory",
    "build-demo-server-factory-copies/card-1",
    "build-demo-home",
    "build-2",
    "build-2-demo-server",
    "build-demolition",
    "build-home",
  ];
  const lsof = folders
    .map((folder, at) => `p${String(at + 1)}\nfcwd\nn/copies/${folder}`)
    .join("\n");
  assert.deepEqual(programsIn(lsof, "/copies/build"), [1, 2, 3, 4]);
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
    const beside = join(copies, "build-demo-server");
    mkdirSync(beside);
    const left = start(join(mine, "apps", "web"));
    const demo = start(beside);
    const neighbour = start(other);
    try {
      await new Promise((resolve) => setTimeout(resolve, 300));
      assert.equal(await stopLeftovers(mine), 2);
      await new Promise((resolve) => setTimeout(resolve, 300));
      assert.equal(running(left.pid ?? 0), false);
      assert.equal(running(demo.pid ?? 0), false);
      assert.equal(running(neighbour.pid ?? 0), true);
      // The copy is gone, its demo's server is not: found all the same.
      const orphan = start(beside);
      rmSync(mine, { recursive: true });
      await new Promise((resolve) => setTimeout(resolve, 300));
      assert.equal(await stopLeftovers(mine), 1);
      await new Promise((resolve) => setTimeout(resolve, 300));
      assert.equal(running(orphan.pid ?? 0), false);
    } finally {
      left.kill("SIGKILL");
      demo.kill("SIGKILL");
      neighbour.kill("SIGKILL");
    }
  },
);
