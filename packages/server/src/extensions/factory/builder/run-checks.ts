// The checks run: one after the other, a product's named parts side by side
// (core: verify-parts.ts), all to the end, each with its own result. A part
// that has to come after another waits for it.

import { holdCheck, runParts } from "@software-factory/core";

import { reportOf } from "./check-report.ts";
import type { Check, CheckOutcome, CheckResult, Shell } from "./checks.ts";
import { commandNotFound, installIfStale } from "./install.ts";
import { realShell } from "../../../checks/shell.ts";

// What a test tool says when it has no tests to run (Playwright's
// `--last-failed` after a run that passed everything).
const NO_TESTS = /\bno tests found\b/i;

type OnStep = (check: Check) => void;

// Runs the checks, each after its packages are there; never throws. A
// recheck with no tests to run is no failure: the full check runs instead.
export async function runChecks(
  copy: string,
  checks: Check[],
  shell: Shell = realShell,
  onStep: OnStep = () => undefined,
): Promise<CheckOutcome> {
  const results: CheckResult[] = [];
  const ended = holdCheck();
  try {
    for (const group of byProduct(withNeeded(checks)))
      results.push(...(await runGroup(copy, group, shell, onStep)));
  } finally {
    ended();
  }
  const failed = results.filter((r) => !r.ok);
  return {
    passed: failed.length === 0,
    report: reportOf(failed),
    failed: failed.map((r) => r.name),
    results,
  };
}

// The checks with what each comes after, which runs again with it.
function withNeeded(checks: Check[]): Check[] {
  const all: Check[] = [];
  const add = (check: Check) => {
    if (all.some((one) => one.name === check.name)) return;
    if (check.after) add(check.after);
    all.push(check);
  };
  for (const check of checks) add(check);
  return all;
}

// A product's parts together, every other check alone.
function byProduct(checks: Check[]): Check[][] {
  const groups = new Map<string, Check[]>();
  checks.forEach((check, at) => {
    const key = check.product ?? `\n${String(at)}`;
    groups.set(key, [...(groups.get(key) ?? []), check]);
  });
  return [...groups.values()];
}

// One product's parts (or one check). A command of its packages missing is
// installed once and run again, after the others ended: an install under
// their feet would fail them.
async function runGroup(
  copy: string,
  checks: Check[],
  shell: Shell,
  onStep: OnStep,
): Promise<CheckResult[]> {
  const [first] = checks;
  if (!first) return [];
  const install = await installIfStale(copy, first.folder, shell);
  if (!install.ok) {
    checks.forEach(onStep);
    return checks.map((check) => ({ ...check, ...install, ms: 0 }));
  }
  const results = await sideBySide(checks, shell, onStep);
  const missing = results.filter((r) => !r.ok && commandNotFound(r.output));
  if (missing.length === 0) return results;
  const again = await installIfStale(copy, first.folder, shell, true);
  if (!again.ok) return results;
  const rerun = await sideBySide(missing, shell, onStep);
  return results.map(
    (result) => rerun.find((one) => one.name === result.name) ?? result,
  );
}

function sideBySide(
  checks: Check[],
  shell: Shell,
  onStep: OnStep,
): Promise<CheckResult[]> {
  const parts = checks.map((check) => ({
    name: check.name,
    ...(check.after ? { after: check.after.name } : {}),
    check,
  }));
  return runParts(parts, async ({ check }) => {
    onStep(check);
    const started = Date.now();
    const said = await runOne(check, shell);
    return { ...said, ms: Date.now() - started };
  });
}

async function runOne(check: Check, shell: Shell) {
  const first = await shell(check.folder, check.command, check.env);
  if (!first.ok && check.full !== undefined && NO_TESTS.test(first.output)) {
    const { full, ...rest } = check;
    return {
      ...rest,
      command: full,
      ...(await shell(check.folder, full, check.env)),
    };
  }
  return { ...check, ...first };
}
