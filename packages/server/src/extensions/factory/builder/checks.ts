// The checks before a pull request: the factory itself runs the verify
// command of every product the branch changed, in the working copy (with
// `npm ci` first where packages are missing or out of date), instead of taking the agent's
// word for it, and checks that each such product uses only the libraries
// its kit's rules and its blueprint name. A failure is written down for the agent's one round of
// fixing and, if it stays, for the pull request. After a red round only what
// failed runs again (the product's recheck command, else its verify), with
// the products the fix touched since: a fix never starts the whole suite over.

import { join } from "node:path";

import type { Disk } from "./disk-pause.ts";
import { checkEnvIn } from "./copy-addresses.ts";
import { type MainOptions, pastMainFailures } from "./main-fails.ts";
import { pastUnreliable } from "./unreliable.ts";
import { alsoFolders, counts, touchesAny } from "./touches.ts";
import {
  extensionsReport,
  knowledgeReport,
  libraryReport,
  mocksReport,
} from "./check-reports.ts";
import { buildShared } from "./shared-builds.ts";
import { firstShell, goingFirst, sayingWhenHeld } from "./goes-first.ts";
import { reportOf } from "./check-report.ts";
import { readFailures } from "../../../checks/test-marks.ts";
import { waitForNewerKobble } from "./older-kobble.ts";
import { gitIn } from "../../../base-branch.ts";
import { stopLeftoversIn } from "./leftovers.ts";
import { madeUpReport } from "./made-up.ts";
import { recordsNamedReport, recordsNotNamed } from "./record-named.ts";
import { runChecks } from "./run-checks.ts";
import { realShell, type Shell } from "../../../checks/shell.ts";

export { runChecks, type Shell };
import {
  type Available,
  FACTORY_FOLDER,
  loadFactory,
  run,
  type VerifyPart,
} from "@software-factory/core";

import type { Cards } from "../../../cards/cards.ts";
import { becauseItReads, readsOf } from "../../../project-tree.ts";
import type { Cost } from "../../../program-costs.ts";

export type Check = {
  name: string;
  folder: string;
  // The other folders and files whose change it also checks: those in
  // `alsoChecks` and those the product reads (core: product-reads.ts).
  also?: string[];
  // Why it runs when nothing the product names itself changed.
  because?: string;
  command: string;
  // Runs only what failed last time; the command when the product has none.
  recheck?: string;
  // Set on a check that runs its recheck command: the full command to run
  // instead when the recheck has no tests to run.
  full?: string;
  // Set on a named part of a product's check: the product its parts run
  // side by side with, and the part that has to run first.
  product?: string;
  after?: Check;
  // Runs one test file again alone, `{file}` in it (unreliable.ts).
  testFile?: string;
  // What the check is told about the copy it runs in (copy-env.ts).
  env?: Record<string, string>;
};
export type CheckResult = Check & {
  ok: boolean;
  output: string;
  // How long it took, and what it cost the computer (program-costs.ts).
  ms?: number;
  cost?: Cost;
  // The copy's file with a failed check's full output (check-report.ts).
  file?: string;
};
export type CheckOutcome = {
  passed: boolean;
  report: string;
  // The checks that failed, by name, and the commit they ran on: what the
  // next round runs again.
  failed?: string[];
  head?: string;
  // Each check that ran, with what it said.
  results?: CheckResult[];
  // Red only by tests that ran out of time: nothing else failed, and each
  // failure could be read.
  timedOut?: boolean;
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
  // went. Told what the checks that passed said.
  publish?: (results: CheckResult[]) => Promise<string | null>;
  // The round before, when this one checks a fix: only what failed then and
  // the products changed since run again.
  earlier?: Earlier;
  // These instead of every check the change calls for (quick-checks.ts).
  only?: Check[];
  // The checks of cards being merged: they go first on this computer.
  first?: boolean;
  // The time a wait is counted from; none: now.
  now?: () => Date;
};

// The checks once, and, when they pass, the work published (committed and
// pushed through the repository's own git hooks); what the hooks refuse is
// one more red check.
export async function checkOnce(options: CheckOptions): Promise<CheckOutcome> {
  const shell = firstShell(options.shell ?? realShell);
  const checked = options.first
    ? await goingFirst(() => checkedOnce({ ...options, shell }))
    : await sayingWhenHeld(options, () => checkedOnce(options));
  if (!checked.passed) return { ...checked, timedOut: onlyOutOfTime(checked) };
  // Published with the mark given back: what a push's hooks run is not held
  // back by this card's own.
  if (!options.publish) return checked;
  const refused = await options.publish(checked.results ?? []);
  return refused === null ? checked : { passed: false, report: refused };
}

async function checkedOnce(options: CheckOptions): Promise<CheckOutcome> {
  const { copy, available, base, onActivity } = options;
  // Servers still running in the copy (an earlier round's, a turn's) would
  // hold the ports the checks start theirs on.
  await stopLeftoversIn(copy, onActivity);
  const changed = await changedFiles(copy, base);
  const head = (await run("git", ["-C", copy, "rev-parse", "HEAD"])).trim();
  const all = options.only ?? checksFor(copy, available, changed);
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
        await pastUnreliable(
          { ...options, changed },
          await runChecks(copy, checks, options.shell, (c) => {
            onActivity(checkingWords(c));
          }),
        ),
      ),
      shared,
    ),
    head,
  };
  let checked = [
    await libraryReport(copy, available, changed, base),
    extensionsReport(copy, available, changed),
    await knowledgeReport(copy),
    mocksReport(copy),
    madeUpReport(copy, available, changed),
  ].reduce(withReport, ran);
  if (options.card !== undefined) {
    const added = await changedFiles(copy, base, "added");
    const misnamed = await neverOnMain(
      copy,
      base,
      recordsNotNamed(options.card, added),
    );
    checked = withReport(checked, recordsNamedReport(options.card, misnamed));
  }
  // The project may have moved to a newer Kobble while the checks ran: then
  // none of this Kobble's findings count, and nothing is pushed.
  await gitIn(copy)(["fetch", "--quiet", "origin", base]);
  await waitForNewerKobble(copy, base, options.now?.() ?? new Date());
  return checked;
}

// Whether the tests that ran out of time are all there is to the report:
// decided on each failed check's full output, not on the report's cut one.
function onlyOutOfTime({ failed, results, report }: CheckOutcome): boolean {
  const red = (results ?? []).filter(
    (one) => !one.ok && (failed ?? []).includes(one.name),
  );
  return (
    red.length > 0 &&
    // No report of another kind was added to theirs.
    report === reportOf(red) &&
    red.every((one) => readFailures(one.output).outOfTime)
  );
}

// Of these files, the ones main has never held. A record main had before and
// a revert took away comes back under its old name: it is not a new one.
async function neverOnMain(
  copy: string,
  base: string,
  files: string[],
): Promise<string[]> {
  const held = await Promise.all(
    files.map((file) =>
      run("git", [
        "-C",
        copy,
        "log",
        `origin/${base}`,
        "--first-parent",
        "-1",
        "--format=%H",
        "--",
        file,
      ]),
    ),
  );
  return files.filter((_, at) => held[at]?.trim() === "");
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
    runIn: (folder, own) => runChecks(folder, own, options.shell),
    onActivity,
  };
}

const checkingWords = ({ name, because, command }: Check): string =>
  because
    ? `Checking ${name} too, as ${because}: ${command}`
    : `Checking ${name}: ${command}`;

// The checks for what the branch changed: each product with a verify command
// and a changed file in its folder, or one it reads, told which copy they run in.
export function checksFor(
  copy: string,
  available: Available,
  changed: string[],
): Check[] {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return [];
  if (changed.length === 0) return [];
  const readsBy = readsOf(copy, loaded.products, changed);
  return loaded.products.flatMap((product) => {
    const command = product.commands.verify;
    const reads = readsBy(product);
    const itself = counts(copy, product, changed);
    if (!command || !(itself || reads.changed)) return [];
    const also = [...alsoFolders(copy, product), ...reads.paths];
    const { recheck, testFile } = product.commands;
    const own = {
      folder: product.folder,
      ...(also.length > 0 ? { also } : {}),
      ...(!itself && reads.changed
        ? { because: becauseItReads(reads.changed) }
        : {}),
      env: checkEnvIn(copy, available, [product]),
      ...(testFile ? { testFile } : {}),
    };
    if (typeof command === "string")
      return [
        {
          ...own,
          name: product.name,
          command,
          ...(recheck ? { recheck } : {}),
        },
      ];
    return partChecks(product.name, command, own);
  });
}

// A check of parts: one check each, so each has a result of its own.
function partChecks(
  product: string,
  parts: VerifyPart[],
  own: Omit<Check, "name" | "command">,
): Check[] {
  const made = new Map<string, Check>();
  return parts.map((part) => {
    const after = part.after === undefined ? undefined : made.get(part.after);
    const check = {
      ...own,
      name: `${product}: ${part.name}`,
      command: part.command,
      product,
      ...(after ? { after } : {}),
    };
    made.set(part.name, check);
    return check;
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
export async function changedSince(
  copy: string,
  head: string,
): Promise<string[]> {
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
