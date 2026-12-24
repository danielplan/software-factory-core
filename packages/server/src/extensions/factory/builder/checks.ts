// The checks before a pull request: the factory itself runs the verify
// command of every product the branch changed, in the working copy (with
// `npm ci` first where packages are missing or out of date), instead of taking the agent's
// word for it, and checks that each such product uses only the libraries
// its kit's rules and its blueprint name. A failure is written down for the agent's one round of
// fixing and, if it stays, for the pull request. After a red round only what
// failed runs again (the product's recheck command, else its verify), with
// the products the fix touched since: a fix never starts the whole suite over.

import { join } from "node:path";

import { inChecksTurn, WAITING_TURN } from "./checks-turn.ts";
import type { Disk } from "./disk-pause.ts";
import { checkEnvOf, envOfCopy } from "./copy-env.ts";
import { type MainOptions, pastMainFailures } from "./main-fails.ts";
import { installIfStale, runOnce } from "./install.ts";
import { reportOf } from "./check-report.ts";
import { alsoFolders, counts, touchesAny } from "./touches.ts";
import {
  extensionsReport,
  knowledgeReport,
  libraryReport,
} from "./check-reports.ts";
import { buildShared } from "./shared-builds.ts";
import { stopLeftoversIn } from "./leftovers.ts";
import { recordsNamedReport, recordsNotNamed } from "./record-named.ts";
import { realShell } from "./shell.ts";
import {
  type Available,
  FACTORY_FOLDER,
  loadFactory,
  run,
} from "@software-factory/core";

import type { Cards } from "../../../cards/cards.ts";

export type Check = {
  name: string;
  folder: string;
  // The other folders whose change it also checks (`alsoChecks`).
  also?: string[];
  command: string;
  // Runs only what failed last time; the command when the product has none.
  recheck?: string;
  // Set on a check that runs its recheck command: the full command to run
  // instead when the recheck has no tests to run.
  full?: string;
  // What the check is told about the copy it runs in (copy-env.ts).
  env?: Record<string, string>;
};
export type CheckResult = Check & { ok: boolean; output: string };
export type Shell = (
  cwd: string,
  command: string,
  env?: Record<string, string>,
) => Promise<{ ok: boolean; output: string }>;
export type CheckOutcome = {
  passed: boolean;
  report: string;
  // The checks that failed, by name, and the commit they ran on: what the
  // next round runs again.
  failed?: string[];
  head?: string;
  // Each check that ran, with what it said.
  results?: CheckResult[];
};
// The round before: what failed in it and the commit it ran on.
export type Earlier = { failed: string[]; head: string };

// Rounds of fixing while a check is red, before the owner is asked.
export const FIX_ROUNDS = 3;

type CheckOptions = {
  copy: string;
  available: Available;
  base: string;
  // The card's number: the records the branch adds are named after it.
  card?: number;
  // The board's cards: a failure main has too is told to the owner on one.
  cards?: Cards;
  shell?: Shell;
  // The disk the run on main waits for (disk-pause.ts).
  disk?: Disk;
  onActivity: (line: string) => void;
  // Why the work did not go (who refused it, in their words); null when it
  // went.
  publish?: () => Promise<string | null>;
  // The round before, when this one checks a fix: only what failed then and
  // the products changed since run again.
  earlier?: Earlier;
};

// The checks once, and, when they pass, the work published (committed and
// pushed through the repository's own git hooks); what the hooks refuse is
// one more red check.
export async function checkOnce(options: CheckOptions): Promise<CheckOutcome> {
  const { copy, available, base, onActivity } = options;
  // Servers still running in the copy (an earlier round's, a turn's) would
  // hold the ports the checks start theirs on.
  await stopLeftoversIn(copy, onActivity);
  const changed = await changedFiles(copy, base);
  const head = (await run("git", ["-C", copy, "rev-parse", "HEAD"])).trim();
  const all = checksFor(copy, available, changed);
  const checks = options.earlier
    ? checksAgain(
        copy,
        all,
        options.earlier.failed,
        await changedSince(copy, options.earlier.head),
      )
    : all;
  // The shared packages first: the products check against their builds.
  const shared = checks.length
    ? await buildShared(copy, available, options.shell ?? realShell, onActivity)
    : "";
  const ran = {
    ...withReport(
      await pastMainFailures(
        mainOptionsOf(options, changed),
        await runChecks(
          copy,
          checks,
          options.shell,
          (c) => {
            onActivity(`Checking ${c.name}: ${c.command}`);
          },
          () => {
            onActivity(WAITING_TURN);
          },
        ),
      ),
      shared,
    ),
    head,
  };
  let checked = withReport(
    withReport(
      withReport(ran, await libraryReport(copy, available, changed, base)),
      extensionsReport(copy, available, changed),
    ),
    await knowledgeReport(copy),
  );
  if (options.card !== undefined)
    checked = withReport(
      checked,
      recordsNamedReport(
        options.card,
        recordsNotNamed(options.card, await changedFiles(copy, base, "added")),
      ),
    );
  if (!checked.passed || !options.publish) return checked;
  const refused = await options.publish();
  return refused === null ? checked : { passed: false, report: refused };
}

// What a failure main has too needs (main-fails.ts).
function mainOptionsOf(options: CheckOptions, changed: string[]): MainOptions {
  const { copy, available, base, onActivity } = options;
  return {
    copy,
    available,
    base,
    changed,
    ...(options.card !== undefined ? { card: options.card } : {}),
    ...(options.cards ? { cards: options.cards } : {}),
    ...(options.shell ? { shell: options.shell } : {}),
    ...(options.disk ? { disk: options.disk } : {}),
    runIn: (folder, own) =>
      runChecks(folder, own, options.shell, undefined, () => {
        onActivity(WAITING_TURN);
      }),
    onActivity,
  };
}

// The checks for what the branch changed: each product with a changed file
// in its folder and a verify command, told which copy they run in.
export function checksFor(
  copy: string,
  available: Available,
  changed: string[],
): Check[] {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return [];
  return loaded.products.flatMap((product) => {
    const command = product.commands.verify;
    return counts(copy, product, changed) && command
      ? [
          {
            name: product.name,
            folder: product.folder,
            ...(product.alsoChecks?.length
              ? { also: alsoFolders(copy, product) }
              : {}),
            command,
            env: envOfCopy(copy, [checkEnvOf(product)]),
            ...(product.commands.recheck
              ? { recheck: product.commands.recheck }
              : {}),
          },
        ]
      : [];
  });
}

// The checks of a round after a fix: the ones that failed, with their
// recheck command, and the ones whose product changed since (the fix, or
// the newest main brought in), in full. The ones that passed and did not
// change are not run again.
export function checksAgain(
  copy: string,
  all: Check[],
  failed: string[],
  since: string[],
): Check[] {
  return all.flatMap((check) => {
    if (failed.includes(check.name))
      return [
        check.recheck
          ? { ...check, command: check.recheck, full: check.command }
          : check,
      ];
    const folders = [check.folder, ...(check.also ?? [])];
    return touchesAny(copy, folders, since) ? [check] : [];
  });
}

// The files changed since a commit, committed or not.
async function changedSince(copy: string, head: string): Promise<string[]> {
  const out = await run("git", ["-C", copy, "diff", "--name-only", head]);
  return out.split("\n").filter((line) => line.trim() !== "");
}

// The outcome with one more failed check's report, when it has one.
function withReport(ran: CheckOutcome, more: string): CheckOutcome {
  if (more === "") return ran;
  return {
    ...ran,
    passed: false,
    report: [ran.report, more].filter((part) => part !== "").join("\n\n"),
  };
}

export async function changedFiles(
  copy: string,
  base: string,
  only: "added" | "all" = "all",
): Promise<string[]> {
  const out = await run("git", [
    "-C",
    copy,
    "diff",
    "--name-only",
    ...(only === "added" ? ["--diff-filter=A"] : []),
    `origin/${base}...HEAD`,
  ]);
  return out.split("\n").filter((line) => line.trim() !== "");
}

// What a test tool says when it has no tests to run (Playwright's
// `--last-failed` after a run that passed everything).
const NO_TESTS = /\bno tests found\b/i;

// Runs the checks, each after its packages are there; never throws. A
// recheck with no tests to run is no failure: the full check runs instead.
// Real checks wait their turn on this computer (see checks-turn.ts).
export async function runChecks(
  copy: string,
  checks: Check[],
  shell: Shell = realShell,
  onStep: (check: Check) => void = () => undefined,
  onWait: () => void = () => undefined,
): Promise<CheckOutcome> {
  const work = () => runEach(copy, checks, shell, onStep);
  if (shell !== realShell || checks.length === 0) return work();
  return inChecksTurn(work, { onWait });
}

async function runEach(
  copy: string,
  checks: Check[],
  shell: Shell,
  onStep: (check: Check) => void,
): Promise<CheckOutcome> {
  const results: CheckResult[] = [];
  for (const check of checks) {
    onStep(check);
    const install = await installIfStale(copy, check.folder, shell);
    if (!install.ok) {
      results.push({ ...check, ...install });
      continue;
    }
    const first = await runOnce(copy, check, shell);
    if (!first.ok && check.full !== undefined && NO_TESTS.test(first.output)) {
      const { full, ...rest } = check;
      results.push({
        ...rest,
        command: full,
        ...(await shell(check.folder, full, check.env)),
      });
    } else results.push({ ...check, ...first });
  }
  const failed = results.filter((r) => !r.ok);
  return {
    passed: failed.length === 0,
    report: reportOf(failed),
    failed: failed.map((r) => r.name),
    results,
  };
}
