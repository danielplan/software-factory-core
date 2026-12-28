import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { test } from "node:test";

import {
  costOf,
  nameOf,
  ownMemory,
  startedIn,
  statOf,
  usageOf,
  withLook,
} from "../src/program-costs.ts";

// What a check costs the computer: its memory at the most, its processor
// time, and which programs held the memory.

const MB = 1024 ** 2;

test(
  "a command's memory and processor time count with what it started",
  { skip: process.platform === "win32" },
  async () => {
    // A shell that starts Node, which holds 200 MB and works a while.
    const work =
      "const held = Buffer.alloc(200 * 1024 ** 2, 1); const end = Date.now() + 1500; while (Date.now() < end); process.stdout.write(String(held.length)); setTimeout(() => {}, 60000)";
    const child = spawn(`"${process.execPath}" -e "${work}"; true`, {
      shell: true,
      detached: true,
      stdio: ["ignore", "pipe", "ignore"],
    });
    const soFar = costOf(child.pid, undefined, 100);
    try {
      await new Promise((done) => child.stdout.once("data", done));
      await new Promise((done) => setTimeout(done, 500));
      const cost = soFar();
      assert.ok(cost);
      assert.ok(cost.memory > 200 * MB, `held ${String(cost.memory)}`);
      assert.ok(cost.memory < 1000 * MB, `held ${String(cost.memory)}`);
      assert.ok(cost.cpu > 500, `took ${String(cost.cpu)} ms`);
      assert.match(cost.largest[0]?.name ?? "", /^node/);
    } finally {
      soFar();
      if (child.pid) process.kill(-child.pid, "SIGKILL");
    }
  },
);

const ps = [
  "  10     1    10   1000   0:01.50 /bin/sh -c npm test",
  "  11    10    10 200000   1:02.00 /usr/bin/node node_modules/.bin/eslint --max-warnings 0",
  // Started by the command, in a group of its own.
  "  12    11    12  50000   0:03.00 /usr/bin/node test/a.test.ts",
  "  20     1    20 900000   1:00:00 /Applications/Other",
].join("\n");

test("only the command's own programs count, also one in a group of its own", () => {
  const mine = startedIn(usageOf(ps), 10);
  assert.deepEqual(
    mine.map((one) => one.pid),
    [10, 11, 12],
  );
  const cost = withLook(undefined, mine);
  assert.ok(cost);
  assert.equal(cost.memory, 251_000 * 1024);
  assert.equal(cost.cpu, 66_500);
  assert.deepEqual(
    cost.largest.map((one) => one.name),
    ["node eslint", "node a.test.ts", "sh"],
  );
});

test("the most memory is kept, and the time goes on", () => {
  const look = (rss: number, time: string) =>
    usageOf(`1 0 1 ${String(rss)} ${time} node`);
  const most = withLook(
    withLook(undefined, look(500, "0:01.00")),
    look(100, "0:04.00"),
  );
  assert.ok(most);
  assert.equal(most.memory, 500 * 1024);
  assert.equal(most.cpu, 4000);
});

test("a program is named without its other arguments, which may hold a key", () => {
  assert.equal(nameOf(["/bin/sh", "-c", "KEY=abc.def npm test"]), "sh");
  assert.equal(nameOf(["node", "-e", "run('a.b')"]), "node");
  assert.equal(
    nameOf(["node", "--test", "/x/a.test.ts", "se.cret"]),
    "node a.test.ts",
  );
});

test("Linux: processor time and own memory, read from /proc", () => {
  assert.deepEqual(
    statOf("7 (a (b) c) S 3 7 7 0 -1 0 0 0 0 0 100 20 30 5 20 0 1 0 99 0 0"),
    { parent: 3, group: 7, cpu: 1550 },
  );
  assert.equal(statOf(""), null);
  assert.equal(
    ownMemory(
      "VmRSS:\t 900 kB\nRssAnon:\t  100 kB\nRssFile:\t 790 kB\nRssShmem:\t 10 kB\nVmSwap:\t 5 kB\n",
    ),
    115 * 1024,
  );
});
