// What a check's output says failed, in the test runners' own marks (Node's
// runner, Vitest, Jest, Playwright), and whether that is all that failed: the
// failures read are compared with each runner's own count, and the marks of
// other failures are looked for. In doubt it is not all, so the check stays
// red (unreliable.ts).

export type FailedTest = { file: string; name: string };

// `*.test.*`, `*.spec.*`, and `-test.` and `-spec.` (NestJS: `*.e2e-spec.ts`).
const TEST_FILE = String.raw`[^\s:'"()]+\.(?<=[.-](?:test|spec)\.)[cm]?[jt]sx?`;
// Node's runner: "test at <file>:<line>:<column>", the test's name next.
const NODE = new RegExp(String.raw`^\s*test at (${TEST_FILE}):\d+:\d+\s*$`);
const NODE_NAME = /^\s*[✖✘×] (.+?)(?: \([\d.]+m?s\))?$/;
// Vitest: "FAIL <file> > <name>". Jest: "FAIL <file>", with the time a slow
// file took, and "● <name>" for each failed test below it.
const FAIL = new RegExp(
  String.raw`^\s*FAIL\s+(?:\|[^|]*\|\s*)?(${TEST_FILE})(?:\s+>\s+(.+?)|\s+\([\d.]+ ?m?s\))?\s*$`,
);
// "● Console" heads what a test logged.
const JEST_NAME = /^\s*● (?!Console\s*$)(.*\S)/;
// Playwright: "✘ 3 [project] › <file>:<line>:<column> › <name>", or "1) …".
const PLAYWRIGHT = new RegExp(
  String.raw`^\s*(?:✘\s+\d+|\d+\))\s+(.*?(${TEST_FILE}):\d+:\d+ › (.+?))(?: \(retry #\d+\))?(?: \([\d.]+(?:ms|s|m)\))?[\s─]*$`,
);
const COLOURS = new RegExp(
  String.raw`${String.fromCharCode(27)}\[[\d;]*m`,
  "g",
);

type Runner = "node" | "vitest" | "jest" | "playwright";

// Each runner's count of what failed, in its summary.
const COUNTS: [Runner, RegExp][] = [
  // A test that ran out of time is "cancelled", and listed with the failed.
  ["node", /^\s*[ℹ#] (?:fail|cancelled) (\d+)\s*$/],
  ["vitest", /^\s*Tests\s+(\d+) failed\b/],
  ["jest", /^\s*Tests:\s+(\d+) failed\b/],
  // A flaky test has the marks of a failed one.
  ["playwright", /^\s*(\d+) (?:failed|flaky|interrupted)\s*$/],
];

// Failures that are no failed test, so no count holds them.
const OTHER_FAILURES = [
  // The type check, the linter, the format check.
  /(?:\(\d+,\d+\): |:\d+:\d+ - |^)error TS\d+:/,
  /^✖ \d+ problems? \(/,
  /^\[warn\] Code style issues/,
  // Tools that run commands side by side.
  /^ERROR: "[^"]*" exited with \d/,
  /^\[[^\]]*\] .* exited with code [1-9]/,
  // A test file that did not run, an error outside the tests, the coverage.
  /⎯ Failed Suites \d+ ⎯/,
  /^\s*Errors\s+\d+ errors?\b/,
  /● Test suite failed to run/,
  /errors? (?:was|were) not a part of any test/,
  /^ERROR: Coverage for /,
  /coverage threshold for /,
  /coverage does not meet threshold/,
];

type Read = {
  tests: Map<string, FailedTest>;
  // Each failed test once, by runner.
  marks: Record<Runner, Set<string>>;
  // The file of the Jest report being read.
  jest: string;
};

function note(read: Read, runner: Runner, key: string, test: FailedTest) {
  read.marks[runner].add(key);
  read.tests.set(`${test.file}\n${test.name}`, test);
}

function readNode(read: Read, line: string, file: string, name: string) {
  note(read, "node", `${line}\n${name}`, { file, name });
}

// Jest's file line names no test: the "●" lines below it do.
function readFail(read: Read, line: string, file: string, name?: string) {
  if (name !== undefined) {
    note(read, "vitest", line.trim(), { file, name });
    return;
  }
  read.jest = file;
  read.tests.set(`${file}\n`, { file, name: "" });
}

function readLine(read: Read, line: string, next: string): void {
  const node = NODE.exec(line)?.[1];
  if (node) {
    readNode(read, line, node, NODE_NAME.exec(next)?.[1] ?? "");
    return;
  }
  const fail = FAIL.exec(line);
  if (fail?.[1]) {
    readFail(read, line, fail[1], fail[2]);
    return;
  }
  readBelow(read, line);
}

// Playwright's lines, and Jest's "●" below a file's.
function readBelow(read: Read, line: string): void {
  const [, key, at, title] = PLAYWRIGHT.exec(line) ?? [];
  if (key && at) {
    note(read, "playwright", key, { file: at, name: title ?? "" });
    return;
  }
  const jest = JEST_NAME.exec(line)?.[1];
  if (jest && read.jest) read.marks.jest.add(`${read.jest}\n${jest}`);
}

// The tests a run's output says failed, and whether they are all that did.
export function readFailures(output: string): {
  tests: FailedTest[];
  all: boolean;
} {
  const lines = output.replace(COLOURS, "").split(/\r?\n/);
  const read: Read = {
    tests: new Map(),
    marks: {
      node: new Set(),
      vitest: new Set(),
      jest: new Set(),
      playwright: new Set(),
    },
    jest: "",
  };
  lines.forEach((line, at) => {
    readLine(read, line, lines[at + 1] ?? "");
  });
  const counted = COUNTS.every(([runner, summary]) => {
    const count = lines.reduce(
      (sum, line) => sum + Number(summary.exec(line)?.[1] ?? 0),
      0,
    );
    return count === read.marks[runner].size;
  });
  const other = lines.some((line) =>
    OTHER_FAILURES.some((mark) => mark.test(line)),
  );
  return { tests: [...read.tests.values()], all: counted && !other };
}

export function failedTests(output: string): FailedTest[] {
  return readFailures(output).tests;
}
