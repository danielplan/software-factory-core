import assert from "node:assert/strict";
import { test } from "node:test";

import { AddressWatch } from "../src/prototypes/address-watch.ts";
import type { VersionRun } from "../src/prototypes/mode.ts";

const run = (over: Partial<VersionRun>): VersionRun =>
  ({
    idea: "X-1",
    version: "a",
    state: "running",
    url: "http://127.0.0.1:1111/",
    ...over,
  }) as VersionRun;

function modeOf(runs: VersionRun[]) {
  const calls: string[] = [];
  return {
    calls,
    mode: {
      view: () => runs,
      set: (_i: string, _v: string, change: Partial<VersionRun>) => {
        calls.push(`set ${JSON.stringify(change)}`);
      },
      start: (i: string, v: string) => {
        calls.push(`start ${i}/${v}`);
        return Promise.resolve(runs[0] as VersionRun);
      },
      copyOf: () => ({ folder: "/nowhere/at/all" }),
    } as never,
  };
}

test("an address that answers is left alone", async () => {
  const { mode, calls } = modeOf([run({})]);
  const watch = new AddressWatch(mode, () => Promise.resolve(true));
  await watch.look();
  await watch.look();
  assert.deepEqual(calls, []);
});

test("one miss waits; two in a row start it again, shown as stopped first", async () => {
  const { mode, calls } = modeOf([run({})]);
  const watch = new AddressWatch(mode, () => Promise.resolve(false));
  await watch.look();
  assert.deepEqual(calls, []);
  await watch.look();
  assert.equal(calls.length, 2);
  assert.match(String(calls[0]), /"state":"stopped","url":null/);
  assert.equal(calls[1], "start X-1/a");
});

test("a miss then an answer resets the count", async () => {
  const { mode, calls } = modeOf([run({})]);
  const says = [false, true, false];
  const watch = new AddressWatch(mode, () =>
    Promise.resolve(says.shift() === true),
  );
  await watch.look();
  await watch.look();
  await watch.look();
  assert.deepEqual(calls, []);
});

test("versions that do not run are not asked", async () => {
  const { mode, calls } = modeOf([run({ state: "starting", url: null })]);
  let asked = 0;
  const watch = new AddressWatch(mode, () => {
    asked++;
    return Promise.resolve(false);
  });
  await watch.look();
  await watch.look();
  assert.equal(asked, 0);
  assert.deepEqual(calls, []);
});
