import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { alive } from "./waiting.ts";
import { portOfKobble, stopOldKobbles } from "../src/old-kobbles.ts";

// Before the supervisor, each update left the old Kobble waiting behind the
// new one. A Kobble that starts and listens stops the others of its folder
// and port; commands that answer and end, other folders and ports stay.

test("the port of a Kobble is read from its command; other commands are not Kobbles", () => {
  const node = "/usr/local/bin/node";
  const script = "/p/node_modules/.bin/software-factory";
  assert.equal(portOfKobble(`${node} ${script} --port 4330`), 4330);
  assert.equal(portOfKobble(`${node} ${script} --port=4331 --no-open`), 4331);
  assert.equal(portOfKobble(`${node} --flag ${script}`), 4300);
  assert.equal(portOfKobble(`${node} ${script} ../shop --local`), 4300);
  assert.equal(portOfKobble(`${node} ${script} card show 5`), null);
  assert.equal(portOfKobble(`${node} ${script} upgrade`), null);
  assert.equal(portOfKobble(`${node} /p/other.js --port 4330`), null);
  assert.equal(portOfKobble(`/bin/vim ${script}`), null);
  // The command that runs Kobble's source is a Kobble too.
  const source = "/p/node_modules/.bin/software-factory-source";
  assert.equal(portOfKobble(`${node} ${source} . --port 4330`), 4330);
});

test(
  "an older Kobble of the same folder and port is stopped, others keep running",
  { skip: process.platform === "win32" },
  async () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), "kobbles-")));
    const here = join(root, "here");
    const elsewhere = join(root, "elsewhere");
    mkdirSync(here);
    mkdirSync(elsewhere);
    const script = join(root, "software-factory");
    writeFileSync(script, "setInterval(() => {}, 1000);\n");
    const start = (cwd: string, ...args: string[]) =>
      spawn(process.execPath, [script, ...args], { cwd, stdio: "ignore" });
    const old = start(here, "--port", "47123", "--no-open");
    const otherPort = start(here, "--port", "47124");
    const otherFolder = start(elsewhere, "--port", "47123");
    const aCommand = start(here, "card", "list");
    const all = [old, otherPort, otherFolder, aCommand];
    await new Promise((resolve) => setTimeout(resolve, 500));
    try {
      const ended = new Promise((resolve) => old.on("exit", resolve));
      // Seen from a Kobble that is none of these (not their parent either).
      assert.equal(await stopOldKobbles(47123, here, 2 ** 22), 1);
      await ended;
      for (const kept of [otherPort, otherFolder, aCommand])
        assert.ok(alive(kept.pid ?? 0));
    } finally {
      for (const child of all) child.kill();
    }
  },
);

test(
  "what started this process is never stopped, however old",
  { skip: process.platform === "win32" },
  async () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), "kobbles-")));
    const script = join(root, "software-factory");
    writeFileSync(script, "setInterval(() => {}, 1000);\n");
    const parent = spawn(process.execPath, [script, "--port", "47125"], {
      cwd: root,
      stdio: "ignore",
    });
    await new Promise((resolve) => setTimeout(resolve, 500));
    try {
      // As if the program were this one's own parent.
      assert.equal(await stopOldKobbles(47125, root, parent.pid), 0);
      assert.ok(alive(parent.pid ?? 0));
    } finally {
      parent.kill();
    }
  },
);
