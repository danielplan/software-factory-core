import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { Cards } from "../src/cards/cards.ts";
import {
  failedTests,
  pastUnreliable,
} from "../src/extensions/factory/builder/unreliable.ts";

// A test that fails in a file the card did not change, and passes alone,
// does not stop the card: it gets one card of its own.

const NODE = [
  "✖ failing tests:",
  "",
  "test at test/clock.test.ts:12:1",
  "✖ the clock ticks (4.2ms)",
].join("\n");

test("the usual test runners' marks name the failing tests", () => {
  assert.deepEqual(failedTests(NODE), [
    { file: "test/clock.test.ts", name: "the clock ticks" },
  ]);
  assert.deepEqual(failedTests(" FAIL  src/a.test.tsx > list > is empty"), [
    { file: "src/a.test.tsx", name: "list > is empty" },
  ]);
  assert.deepEqual(failedTests("  1) [web] › e2e/a.spec.ts:3:1 › opens ───"), [
    { file: "e2e/a.spec.ts", name: "opens" },
  ]);
  // A linter naming a test file is no failing test.
  assert.deepEqual(failedTests("test/clock.test.ts\n  1:1  error  x"), []);
});

function stage({ again = true, changed = [] as string[] } = {}) {
  const copy = mkdtempSync(join(tmpdir(), "unreliable-"));
  mkdirSync(join(copy, "test"));
  writeFileSync(join(copy, "test", "clock.test.ts"), "");
  const made: { title: string; closed: boolean }[] = [];
  const cards = {
    list: () => Promise.resolve(made),
    create: (title: string) => {
      made.push({ title, closed: false });
      return Promise.resolve({ number: made.length });
    },
  } as unknown as Cards;
  const commands: string[] = [];
  const run = () =>
    pastUnreliable(
      {
        copy,
        changed,
        cards,
        card: 7,
        onActivity: () => undefined,
        shell: (_cwd, command) => {
          commands.push(command);
          return Promise.resolve({ ok: again, output: "" });
        },
      },
      {
        passed: false,
        report: "red",
        failed: ["App"],
        results: [
          {
            name: "App",
            folder: copy,
            command: "npm test",
            testFile: "npm test -- {file}",
            ok: false,
            output: NODE,
          },
        ],
      },
    );
  return { run, made, commands };
}

test("it passes alone: the card goes on, with one card for the test", async () => {
  const { run, made, commands } = stage();
  assert.equal((await run()).passed, true);
  assert.equal((await run()).passed, true);
  assert.deepEqual(
    made.map((one) => one.title),
    ["Unreliable test: the clock ticks (test/clock.test.ts)"],
  );
  assert.match(commands[0] ?? "", /^npm test -- ".*clock\.test\.ts"$/);
});

test("it fails again alone: red, as before", async () => {
  const { run, made } = stage({ again: false });
  assert.equal((await run()).passed, false);
  assert.deepEqual(made, []);
});

test("a test in a file the card changed is red at once", async () => {
  const { run, commands } = stage({ changed: ["test/clock.test.ts"] });
  assert.equal((await run()).passed, false);
  assert.deepEqual(commands, []);
});
