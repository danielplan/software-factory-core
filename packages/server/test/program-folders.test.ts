import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { foldersOf, programFolders } from "../src/program-folders.ts";

// How Kobble finds what runs in a folder.

test("lsof's lines are read as programs with their folders", () => {
  const said = ["p101", "fcwd", "n/a", "p102", "fcwd", "n/b c", "n/d", ""];
  assert.deepEqual(foldersOf(said.join("\n")), [
    { pid: 101, folder: "/a" },
    { pid: 102, folder: "/b c" },
    { pid: 102, folder: "/d" },
  ]);
  assert.deepEqual(foldersOf("n/nobody"), []);
});

test(
  "a running program is found with its folder, among all or by its number",
  { skip: process.platform === "win32" },
  async () => {
    const cwd = realpathSync(mkdtempSync(join(tmpdir(), "runs-here-")));
    const child = spawn(process.execPath, ["-e", "setTimeout(()=>{},60000)"], {
      cwd,
      stdio: "ignore",
    });
    const pid = child.pid ?? 0;
    try {
      const here = { pid, folder: cwd };
      const all = await programFolders();
      assert.deepEqual(
        all.filter((one) => one.pid === pid),
        [here],
      );
      assert.deepEqual(await programFolders([pid]), [here]);
      assert.deepEqual(await programFolders([]), []);
    } finally {
      const ended = new Promise((resolve) => child.on("exit", resolve));
      child.kill("SIGKILL");
      await ended;
    }
    assert.deepEqual(await programFolders([pid]), []);
  },
);
