import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { Cards } from "../src/cards/cards.ts";
import { failedTests, readFailures } from "../src/checks/test-marks.ts";
import { pastUnreliable } from "../src/extensions/factory/builder/unreliable.ts";

// A test that fails in a file the card did not change, and passes alone,
// does not stop the card: it gets one card of its own.

const NODE = [
  "ℹ fail 1",
  "ℹ cancelled 0",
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

function stage({ again = true, changed = [] as string[], output = NODE } = {}) {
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
            output,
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

// Each output as the runner prints it, cut down to the lines that are read.
const vitest = (file: string) =>
  [
    "⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯",
    ` FAIL  ${file} > an order goes through`,
    "AssertionError: expected 1 to be 2 // Object.is equality",
    "⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯",
    " Test Files  1 failed (1)",
    "      Tests  1 failed | 3 passed (4)",
  ].join("\n");
const jest = [
  "FAIL test/app.e2e-spec.ts (5.1 s)",
  "  ● Console",
  "    console.log",
  "  ● App (e2e) › / (GET)",
  "  ● App (e2e) › /health (GET)",
  "Test Suites: 1 failed, 1 total",
  "Tests:       2 failed, 2 total",
].join("\n");
const playwright = [
  "  ✘  1 [web] › e2e/a.e2e-spec.ts:3:1 › opens (30ms)",
  "  ✘  2 [web] › e2e/a.e2e-spec.ts:3:1 › opens (retry #1) (1.2s)",
  "  1) [web] › e2e/a.e2e-spec.ts:3:1 › opens ──────",
  "    Retry #1 ───────",
  "  1 failed",
  "    [web] › e2e/a.e2e-spec.ts:3:1 › opens ───────",
  "  4 passed (2.0s)",
].join("\n");
const timedOut = [
  "ℹ fail 1",
  "ℹ cancelled 1",
  "test at test/a-test.mjs:3:23",
  "✖ bad (0.9ms)",
  "test at test/a-test.mjs:3:60",
  "✖ slow (49.9ms)",
].join("\n");

test("end-to-end test files are read, with all their runner counted", () => {
  for (const [output, files] of [
    [vitest("src/a.e2e-spec.ts"), ["src/a.e2e-spec.ts"]],
    [jest, ["test/app.e2e-spec.ts"]],
    [playwright, ["e2e/a.e2e-spec.ts"]],
    [timedOut, ["test/a-test.mjs", "test/a-test.mjs"]],
  ] as const) {
    const read = readFailures(output);
    assert.equal(read.all, true, output);
    assert.deepEqual(
      read.tests.map((one) => one.file).filter((_, at) => at < files.length),
      files,
    );
  }
});

const MORE = {
  "a failing test that is not recognised": [
    NODE,
    vitest("test/orders.check.ts"),
  ],
  "a second test of the same runner that is not recognised": [
    vitest("src/a.e2e-spec.ts").replace("1 failed |", "2 failed |"),
  ],
  "a type error": [NODE, "src/a.ts(3,7): error TS2322: Type 'string'."],
  "a lint error": [NODE, "✖ 1 problem (1 error, 0 warnings)"],
  "a test file that did not load": [NODE, "⎯⎯⎯ Failed Suites 1 ⎯⎯⎯"],
  "no count at all": ["test at test/clock.test.ts:12:1", "✖ the clock ticks"],
};

for (const [what, output] of Object.entries(MORE))
  test(`beside a test that passes alone, ${what} stays red`, async () => {
    const { run, commands } = stage({ output: output.join("\n") });
    assert.equal((await run()).passed, false);
    assert.deepEqual(commands, []);
  });
