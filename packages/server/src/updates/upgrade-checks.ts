// The checks of the hook before a push failed in Kobble's upgrade. Before it
// stops, the same rule as for a card (checks/alone.ts): a test file that
// failed (Node crashing in it, say) runs again alone. A card has a result for
// each check; the upgrade has only what the hook said, so the failed checks
// are found in it: lefthook's summary for the hooks' jobs, then the list and
// the output of `software-factory verify` for the products. Anything it
// cannot place keeps the upgrade stopped.

import { join } from "node:path";
import { stripVTControlCharacters } from "node:util";

import {
  FACTORY_FOLDER,
  findProducts,
  logEvent,
  type Product,
} from "@software-factory/core";

import { type FailedCheck, passedAlone } from "../checks/alone.ts";
import type { Shell } from "../checks/shell.ts";
import { failedJobsIn } from "./upgrade-problem.ts";

// The job of the hook before a push that runs `software-factory verify`.
const VERIFY_JOB = "verify";
// A job lefthook never started because one before it failed.
const JOB_LEFT_OUT = "(skip) broken pipe";
const LIST = "These checks failed:";

// A product's check as `software-factory verify` names it, with the line its
// output starts after.
type Check = {
  name: string;
  command: string;
  product: Product;
  starts: (line: string) => boolean;
};

export async function onlyUnreliable(
  copy: string,
  said: string,
  to: string,
  steps: {
    project?: string;
    baseBranch: () => Promise<string>;
    run: (folder: string, command: string, args: string[]) => Promise<string>;
    shell?: Shell;
  },
): Promise<boolean> {
  const failed = failedChecks(copy, said);
  if (failed === null) return false;
  const base = await steps.baseBranch();
  const diff = await steps.run(copy, "git", [
    "diff",
    "--name-only",
    `origin/${base}...HEAD`,
  ]);
  const log = (why: string) => {
    logEvent({
      what: "update.test-again",
      why: `Kobble ${to}'s upgrade: ${why}`,
      ...(steps.project ? { project: steps.project } : {}),
    });
  };
  const options = {
    copy,
    changed: diff.split("\n").filter((line) => line.trim() !== ""),
    ...(steps.shell ? { shell: steps.shell } : {}),
    onActivity: log,
  };
  for (const check of failed)
    if ((await passedAlone(options, check)) === null) {
      log("the failed check did not pass alone, so it stops");
      return false;
    }
  log("the failed test files passed alone, so it goes on");
  return true;
}

// The products' checks that failed, each with its own output; null when
// anything else failed too, or what failed cannot be told.
function failedChecks(copy: string, said: string): FailedCheck[] | null {
  const lines = stripVTControlCharacters(said).split(/\r?\n/);
  if (!onlyVerifyFailed(lines)) return null;
  const list = lines.lastIndexOf(LIST);
  if (list === -1) return null;
  // Up to lefthook's summary, which marks its jobs alike without colours.
  const listed = lines
    .slice(list + 1, summaryIn(lines))
    .filter((line) => line.trimStart().startsWith("✗ "));
  const checks = checksIn(copy);
  const failed = listed.map((line) => {
    const check = checks.find((one) =>
      line.trim().startsWith(`✗ ${one.name}: ${one.command} (in `),
    );
    const testFile = check?.product.commands.testFile;
    if (!check || !testFile) return null;
    const output = outputOf(lines.slice(0, list), check, checks);
    if (output === null) return null;
    return { folder: check.product.folder, output, testFile };
  });
  const found = failed.filter((one) => one !== null);
  return found.length === 0 || found.length !== listed.length ? null : found;
}

// Where lefthook's summary starts; -1 without one.
function summaryIn(lines: string[]): number {
  return lines.findLastIndex((line) => line.startsWith("summary: "));
}

// Lefthook's summary names the verify job alone, and left none out.
function onlyVerifyFailed(lines: string[]): boolean {
  const summary = summaryIn(lines);
  if (summary === -1 || lines.some((line) => line.includes(JOB_LEFT_OUT)))
    return false;
  const jobs = failedJobsIn(lines.slice(summary + 1));
  return jobs.length === 1 && jobs[0] === VERIFY_JOB;
}

function checksIn(copy: string): Check[] {
  return findProducts(join(copy, FACTORY_FOLDER)).products.flatMap(
    (product) => {
      const verify = product.commands.verify;
      if (!verify) return [];
      if (typeof verify === "string") {
        const start = `▶ ${product.id}: ${verify}`;
        return [
          {
            name: product.id,
            command: verify,
            product,
            starts: (line: string) => line === start,
          },
        ];
      }
      // A part's output comes when it ends, under its ✓ or ✘.
      return verify.map(({ name, command }) => {
        const full = `${product.id}: ${name}`;
        return {
          name: full,
          command,
          product,
          starts: (line: string) =>
            line.startsWith(`✘ ${full} (`) || line.startsWith(`✓ ${full} (`),
        };
      });
    },
  );
}

// What one check said: from the line it starts after to where the next
// check's words begin.
function outputOf(lines: string[], check: Check, all: Check[]): string | null {
  const from = lines.findLastIndex(check.starts);
  if (from === -1) return null;
  const rest = lines.slice(from + 1);
  const next = rest.findIndex((line) =>
    all.some(
      (one) => one.starts(line) || line === `▶ ${one.name}: ${one.command}`,
    ),
  );
  return (next === -1 ? rest : rest.slice(0, next)).join("\n");
}
