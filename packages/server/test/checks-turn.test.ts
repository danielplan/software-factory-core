import assert from "node:assert/strict";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { inChecksTurn } from "../src/extensions/factory/builder/checks-turn.ts";

// Checks run one at a time on a computer: two cards' whole suites at once
// made tests fail by their time limits at random, and builders asked the
// owner to raise them.

const folder = mkdtempSync(join(tmpdir(), "checks-turn-"));

test("a second run waits until the first one is done", async () => {
  const file = join(folder, "turn");
  const order: string[] = [];
  let waited = 0;
  let release = () => {};
  const first = inChecksTurn(
    async () => {
      order.push("first starts");
      await new Promise<void>((done) => (release = done));
      order.push("first ends");
    },
    { file, pollMs: 10 },
  );
  await new Promise((done) => setTimeout(done, 20));
  const second = inChecksTurn(
    async () => {
      order.push("second starts");
    },
    { file, pollMs: 10, onWait: () => waited++ },
  );
  await new Promise((done) => setTimeout(done, 50));
  release();
  await Promise.all([first, second]);
  assert.deepEqual(order, ["first starts", "first ends", "second starts"]);
  assert.equal(waited, 1);
  assert.equal(existsSync(file), false);
});

test("a turn held by a process that is gone is taken over", async () => {
  const file = join(folder, "left-over");
  writeFileSync(file, "999999999");
  let waited = false;
  const ran = await inChecksTurn(async () => "ran", {
    file,
    pollMs: 10,
    onWait: () => (waited = true),
  });
  assert.equal(ran, "ran");
  assert.equal(waited, false);
});

test("the turn is given back when the checks throw", async () => {
  const file = join(folder, "throws");
  await assert.rejects(
    inChecksTurn(
      async () => {
        throw new Error("broken");
      },
      { file },
    ),
  );
  assert.equal(existsSync(file), false);
});
