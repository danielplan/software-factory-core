import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { startWith } from "../src/app/start.ts";
import { otherKobble, RUNNING_FILE } from "../src/owner/running.ts";

// A second Kobble on a project that one already serves does not start.

function project(): string {
  const folder = mkdtempSync(join(tmpdir(), "second-"));
  mkdirSync(join(folder, "factory", "settings"), { recursive: true });
  writeFileSync(
    join(folder, "factory", "factory.json"),
    JSON.stringify({ name: "Co", about: "A test.", products: [] }),
  );
  return folder;
}

const claude = { run: () => Promise.resolve({ ok: true, text: "" }) };
const standIns = {
  cli: {
    run: () => Promise.resolve({ code: 1, out: "", err: "" }),
    start: () => ({ answer: () => {}, done: Promise.resolve(1) }),
  },
};
const start = (folder: string, page?: () => string) =>
  startWith(
    { project: folder, port: 0, headless: true, claude },
    { ...standIns, ...(page ? { pageAt: page } : {}) },
  );

test("a second Kobble on the project declines and says where the first is", async () => {
  const folder = project();
  const first = await start(folder);
  assert.ok(first.ok, JSON.stringify(first));
  const second = await start(folder);
  assert.equal(second.ok, false);
  assert.ok(!second.ok);
  assert.match(
    second.problems.join(" "),
    new RegExp(`already running on this project, at ${first.address}\\.`),
  );
  await first.stop();
  const third = await start(folder, () => "http://localhost:4300");
  assert.ok(third.ok, JSON.stringify(third));
  // Behind the hub, the owner is told the hub's page.
  assert.equal(
    await otherKobble(join(folder, "factory")),
    "http://localhost:4300",
  );
  await third.stop();
});

test("what a crashed Kobble left behind holds nobody back", async () => {
  const factory = join(project(), "factory");
  const left = (pid: number, port: number) => {
    writeFileSync(join(factory, RUNNING_FILE), JSON.stringify({ pid, port }));
  };
  left(999_999_999, 4300);
  assert.equal(await otherKobble(factory), null);
  // A process with that number is there, but nothing answers on the port.
  left(process.pid, 1);
  assert.equal(await otherKobble(factory), null);
});
