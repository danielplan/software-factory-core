import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  coreShare,
  coreSlots,
  holdCheck,
  holdFirst,
  macAvailable,
  sharedWorkers,
  takeCore,
} from "../src/index.ts";

// The computer's cores, shared between everything that tests on it.

const GB = 2 ** 30;

test("as many test files as cores, with memory kept for the person", () => {
  assert.equal(coreSlots(12, 32 * GB), 12);
  assert.equal(coreSlots(32, 64 * GB), 32);
  assert.equal(coreSlots(32, 16 * GB), 8);
  assert.equal(coreSlots(2, 8 * GB), 1);
});

const folder = () => mkdtempSync(join(tmpdir(), "cores-"));
const plenty = { slots: 2, free: () => 8 * GB, pollMs: 1 };

// Whether a take is still waiting after a few looks.
async function waits(taking: Promise<() => void>): Promise<boolean> {
  let got = false;
  void taking.then(() => (got = true));
  await new Promise((done) => setTimeout(done, 30));
  return !got;
}

test("no more than the slots at once; one given back goes to who waits", async () => {
  const where = folder();
  const first = await takeCore(where, plenty);
  const second = await takeCore(where, plenty);
  const third = takeCore(where, plenty);
  assert.equal(await waits(third), true);
  first();
  (await third)();
  second();
  assert.deepEqual(readdirSync(where), []);
});

test("with little memory free, nobody starts beside another", async () => {
  const where = folder();
  const low = { ...plenty, free: () => 0 };
  const only = await takeCore(where, low);
  const next = takeCore(where, low);
  assert.equal(await waits(next), true);
  only();
  (await next)();
});

test("what a process that is gone left is taken over", async () => {
  const where = folder();
  // No process has this number.
  writeFileSync(join(where, "core-0"), "999999999");
  const taken = await takeCore(where, { ...plenty, slots: 1 });
  taken();
  assert.deepEqual(readdirSync(where), []);
});

test("checks running at once each get their part; one alone is told nothing", () => {
  const where = folder();
  const first = holdCheck(where);
  assert.equal(sharedWorkers(where, 9), undefined);
  const second = holdCheck(where);
  assert.equal(sharedWorkers(where, 9), 4);
  first();
  second();
  assert.equal(sharedWorkers(join(where, "none"), 9), undefined);
});

test("while a run goes first, the others get a small share and it the rest", async () => {
  const where = folder();
  const turns = { ...plenty, slots: 4, share: 1 };
  const done = holdFirst(where);
  const other = await takeCore(where, turns);
  const next = takeCore(where, turns);
  assert.equal(await waits(next), true, "the others hold their share only");
  const first = { ...turns, first: true };
  const its = [
    await takeCore(where, first),
    await takeCore(where, first),
    await takeCore(where, first),
  ];
  // The run that went first is over: everybody takes what is free.
  done();
  for (const giveBack of its) giveBack();
  (await next)();
  other();
  assert.deepEqual(readdirSync(where), []);
});

test("the first run leaves the share only while one of the others waits", async () => {
  const where = folder();
  const turns = { ...plenty, slots: 2, share: 1 };
  const first = { ...turns, first: true };
  const done = holdFirst(where);
  const alone = [await takeCore(where, first), await takeCore(where, first)];
  const other = takeCore(where, turns);
  assert.equal(await waits(other), true, "what is running is not stopped");
  alone[1]?.();
  (await other)();
  alone[0]?.();
  done();
});

test("with no share, nobody takes the next turn before the first run", async () => {
  const where = folder();
  const one = { ...plenty, slots: 1, share: 0 };
  const running = await takeCore(where, one);
  const done = holdFirst(where);
  const other = takeCore(where, one);
  const first = takeCore(where, { ...one, first: true });
  running();
  assert.equal(await waits(other), true);
  (await first)();
  done();
  (await other)();
});

test("the mark of a run whose process is gone holds nobody back", async () => {
  const where = folder();
  writeFileSync(join(where, "first-999999999-x"), "999999999");
  const taken = await takeCore(where, { ...plenty, slots: 2, share: 0 });
  taken();
  assert.deepEqual(readdirSync(where), []);
});

test("a tool that takes no turns gets the share while another goes first", () => {
  const where = folder();
  assert.equal(coreShare(12), 3);
  assert.equal(coreShare(2), 1);
  assert.equal(coreShare(1), 1);
  const done = holdFirst(where);
  assert.equal(sharedWorkers(where, 12), 3);
  assert.equal(sharedWorkers(where, 12, true), undefined);
  done();
  assert.equal(sharedWorkers(where, 12), undefined);
});

test("counts what macOS gives back as free memory", () => {
  const stat =
    "Mach Virtual Memory Statistics: (page size of 16384 bytes)\nPages free: 10.\nPages inactive: 20.\nPages speculative: 2.\n";
  assert.equal(macAvailable(stat), 32 * 16384);
});

test("memory is not asked while every core is taken", async () => {
  const where = folder();
  let asked = 0;
  const free = () => (asked++, 8 * GB);
  const first = await takeCore(where, { ...plenty, slots: 1, free });
  const next = takeCore(where, { ...plenty, slots: 1, free });
  assert.equal(await waits(next), true);
  assert.equal(asked, 0);
  first();
  (await next)();
});
