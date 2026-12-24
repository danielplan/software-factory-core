// An unreliable test does not stop a card. When a test fails in a file the
// card did not change, the product names a command for one test file
// (commands.testFile), and that file passes when it runs again alone, the card
// goes on and the test gets a card in the Backlog: one per test, not one per
// failure. Only a test runner's own marks count as a failing test, so a
// failing linter or type check is never taken for one.

import { existsSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

import type { Cards } from "../../../cards/cards.ts";
import { reportOf } from "./check-report.ts";
import type { CheckOutcome, CheckResult, Shell } from "./checks.ts";
import { realShell } from "./shell.ts";

export type FailedTest = { file: string; name: string };

export type UnreliableOptions = {
  copy: string;
  // The files the card changed.
  changed: string[];
  card?: number;
  cards?: Cards;
  shell?: Shell;
  onActivity: (line: string) => void;
};

// More failing files than this is not one unreliable test.
const MOST_FILES = 5;

const TEST_FILE = String.raw`[^\s:'"()]+\.(?:test|spec)\.[cm]?[jt]sx?`;
// Node's runner: "test at <file>:<line>:<column>", the test's name next.
const NODE = new RegExp(String.raw`^\s*test at (${TEST_FILE}):\d+:\d+\s*$`);
const NODE_NAME = /^\s*[✖✘×] (.+?)(?: \([\d.]+m?s\))?$/;
// Vitest and Jest: "FAIL <file> > <name>".
const FAIL = new RegExp(
  String.raw`^\s*FAIL\s+(?:\|[^|]*\|\s*)?(${TEST_FILE})(?:\s+>\s+(.+?))?\s*$`,
);
// Playwright: "✘ 3 [project] › <file>:<line>:<column> › <name>", or "1) …".
const PLAYWRIGHT = new RegExp(
  String.raw`^\s*(?:✘\s+\d+|\d+\))\s.*?(${TEST_FILE}):\d+:\d+ › (.+?)(?: \([\d.]+m?s\))?[\s─]*$`,
);
const COLOURS = new RegExp(
  String.raw`${String.fromCharCode(27)}\[[\d;]*m`,
  "g",
);

// The tests a run's output says failed.
export function failedTests(output: string): FailedTest[] {
  const lines = output.replace(COLOURS, "").split("\n");
  const found = new Map<string, FailedTest>();
  lines.forEach((line, at) => {
    const node = NODE.exec(line);
    const other = node ?? FAIL.exec(line) ?? PLAYWRIGHT.exec(line);
    const file = other?.[1];
    if (!file) return;
    const name = node
      ? (NODE_NAME.exec(lines[at + 1] ?? "")?.[1] ?? "")
      : (other[2] ?? "");
    found.set(`${file}\n${name}`, { file, name });
  });
  return [...found.values()];
}

// The outcome without the checks whose failing tests passed alone.
export async function pastUnreliable(
  options: UnreliableOptions,
  outcome: CheckOutcome,
): Promise<CheckOutcome> {
  const passed = new Set<string>();
  for (const result of outcome.results ?? []) {
    if (result.ok || !result.testFile) continue;
    const tests = testsOf(options, result);
    if (tests === null || !(await passAlone(options, result, tests))) continue;
    passed.add(result.name);
    for (const one of tests) await tellOnce(options, one);
  }
  if (passed.size === 0) return outcome;
  const remaining = (outcome.results ?? []).filter(
    (result) => !result.ok && !passed.has(result.name),
  );
  return {
    ...outcome,
    passed: remaining.length === 0,
    report: reportOf(remaining),
    failed: remaining.map((result) => result.name),
  };
}

type InCopy = FailedTest & { path: string };

// The failed tests with where their files are; null when the check does not
// qualify: no test named, a file the card changed or that is not found, or
// too many.
function testsOf(
  { copy, changed }: UnreliableOptions,
  result: CheckResult,
): InCopy[] | null {
  const tests: InCopy[] = [];
  for (const one of failedTests(result.output)) {
    // Named from the product's folder or from the copy's top.
    const path = [result.folder, copy]
      .map((folder) => resolve(folder, one.file))
      .find((file) => existsSync(file));
    if (!path) return null;
    const file = relative(copy, path).split(sep).join("/");
    if (file.startsWith("..") || changed.includes(file)) return null;
    tests.push({ ...one, file, path });
  }
  const files = new Set(tests.map((one) => one.file));
  return files.size === 0 || files.size > MOST_FILES ? null : tests;
}

async function passAlone(
  options: UnreliableOptions,
  result: CheckResult,
  tests: InCopy[],
): Promise<boolean> {
  const shell = options.shell ?? realShell;
  for (const path of new Set(tests.map((one) => one.path))) {
    const file = relative(options.copy, path).split(sep).join("/");
    options.onActivity(`A test failed in ${file}: running it again alone`);
    const command = (result.testFile ?? "").replaceAll(
      "{file}",
      JSON.stringify(join(path)),
    );
    const again = await shell(result.folder, command, result.env);
    if (!again.ok) return false;
  }
  return true;
}

// The test's card in the Backlog, unless it has one that is open.
async function tellOnce(
  { cards, card, onActivity }: UnreliableOptions,
  test: InCopy,
): Promise<void> {
  if (!cards) return;
  const what = test.name ? `${test.name} (${test.file})` : test.file;
  const title = `Unreliable test: ${what}`.slice(0, 200);
  onActivity(`It passed alone, so the card goes on: ${what}`);
  try {
    const known = (await cards.list()).some(
      (one) => one.title === title && !one.closed,
    );
    if (known) return;
    const named = test.name ? `: ${test.name}` : "";
    const who = card === undefined ? "a card" : `card #${String(card)}`;
    await cards.create(
      title,
      [
        `This test failed while all tests ran for ${who}, which did not change its file, and passed when the file ran again alone:`,
        `\`${test.file}\`${named}`,
        "Make it pass every time.",
      ].join("\n\n"),
      "backlog",
    );
  } catch (error) {
    onActivity(
      `The card "${title}" could not be filed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
