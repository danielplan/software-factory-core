import assert from "node:assert/strict";
import { test } from "node:test";

import {
  interpreterCheck,
  interpretersHere,
  type Probe,
  shellNote,
} from "../src/extensions/factory/builder/shell-note.ts";

const answering =
  (...working: string[]): Probe =>
  (program) =>
    Promise.resolve(working.includes(program));

test("the interpreters that run are found, the others are not", async () => {
  const found = await interpreterCheck(answering("node", "python"))();
  assert.deepEqual([...found], ["node", "python"]);
});

// Issue #413: on Windows `python3` was a stub that waited instead of failing.
test("a stub that hangs is reported as missing", async () => {
  const probe: Probe = (program) =>
    program === "python3"
      ? new Promise(() => {})
      : Promise.resolve(program === "node");
  const found = await interpreterCheck(probe, 20)();
  assert.deepEqual([...found], ["node"]);
});

test("a program that cannot be started is reported as missing", async () => {
  const found = await interpreterCheck(() => Promise.reject(new Error("x")))();
  assert.equal(found.size, 0);
});

test("each program is tried once for the factory's life", async () => {
  const tried: string[] = [];
  const check = interpreterCheck((program) => {
    tried.push(program);
    return Promise.resolve(true);
  });
  await check();
  await check();
  assert.deepEqual(tried, ["node", "python3", "python"]);
});

test("this computer runs node", async () => {
  assert.ok((await interpretersHere()).has("node"));
});

test("the note says the limit, to pass a longer timeout and to split chains", () => {
  const note = shellNote(new Set(["node", "python3"]));
  assert.match(note, /^## Your shell/);
  assert.match(note, /up to 10 minutes/);
  assert.match(note, /exit 143/);
  assert.match(note, /`timeout`.*600000 ms/);
  assert.match(note, /Split a long chain of commands/);
});

test("the note names the interpreters found", () => {
  const note = shellNote(new Set(["node", "python3", "python"]));
  assert.match(note, /`node`, `python3`, `python`/);
  assert.doesNotMatch(note, /use `node` for small scripts/);
});

test("the note says to use node when Python is missing or a stub", () => {
  assert.match(shellNote(new Set(["node"])), /use `node` for small scripts/);
  assert.match(
    shellNote(new Set(["node", "python"])),
    /`python3` is missing.*use `python`/,
  );
  assert.match(shellNote(new Set()), /None of `node`/);
});
