import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { endStrays } from "../src/prototypes/strays.ts";

const later = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

test("a server left running from a version's copy is ended before a new start", async () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "strays-")));
  const folder = join(base, "copy");
  const { mkdirSync } = await import("node:fs");
  mkdirSync(folder);
  const stray = spawn(
    process.execPath,
    [
      "-e",
      "require('node:net').createServer().listen(0,'127.0.0.1');setInterval(()=>{},1000)",
    ],
    { cwd: folder, stdio: "ignore" },
  );
  const gone = new Promise<void>((done) => {
    stray.on("exit", () => {
      done();
    });
  });
  await later(800);
  endStrays(folder, undefined);
  await Promise.race([gone, later(4000)]);
  assert.notEqual(stray.exitCode === null && stray.signalCode === null, true);
  assert.ok(existsSync(`${folder}.start.log`));
  assert.match(readFileSync(`${folder}.start.log`, "utf8"), /ended 1 strays/);
});

test("the server of the version itself is left alone", async () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "strays-")));
  const { mkdirSync } = await import("node:fs");
  const folder = join(base, "copy");
  mkdirSync(folder);
  const own = spawn(
    process.execPath,
    [
      "-e",
      "require('node:net').createServer().listen(0,'127.0.0.1');setInterval(()=>{},1000)",
    ],
    { cwd: folder, stdio: "ignore" },
  );
  await later(800);
  endStrays(folder, own.pid);
  await later(300);
  assert.equal(own.exitCode, null);
  assert.equal(own.signalCode, null);
  own.kill();
});
