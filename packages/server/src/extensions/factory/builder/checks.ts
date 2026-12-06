// The checks before a pull request: the factory itself runs the verify
// command of every product the branch changed, in the working copy (with
// `npm ci` first where packages are missing), instead of taking the agent's
// word for it, and checks that each such product uses only the libraries
// its kit's rules and its blueprint name. A failure is written down for the agent's one round of
// fixing and, if it stays, for the pull request. After a red round only what
// failed runs again (the product's recheck command, else its verify), with
// the products the fix touched since: a fix never starts the whole suite over.

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { recordsNamedReport, recordsNotNamed } from "./record-named.ts";
import {
  type Available,
  FACTORY_FOLDER,
  loadFactory,
  readTeamExtensions,
  run,
  TEAM_EXTENSIONS_FOLDER,
  knowledgeBaseOf,
} from "@software-factory/core";
import { unlistedPackagesOf } from "@software-factory/kits";

import { checkKnowledge } from "../../../knowledge-check.ts";

export type Check = {
  name: string;
  folder: string;
  command: string;
  // Runs only what failed last time; the command when the product has none.
  recheck?: string;
};
export type CheckResult = Check & { ok: boolean; output: string };
export type Shell = (
  cwd: string,
  command: string,
) => Promise<{ ok: boolean; output: string }>;
export type CheckOutcome = {
  passed: boolean;
  report: string;
  // The checks that failed, by name, and the commit they ran on: what the
  // next round runs again.
  failed?: string[];
  head?: string;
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
  shell?: Shell;
  onActivity: (line: string) => void;
  // What the git hooks said when they refused the work; null when it went.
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
  const ran = {
    ...(await runChecks(copy, checks, options.shell, (c) => {
      onActivity(`Checking ${c.name}: ${c.command}`);
    })),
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
  return refused === null
    ? checked
    : { passed: false, report: `The git hooks refused it:\n\n${refused}` };
}

const HOUR = 60 * 60_000;
const TAIL = 30;
const FAILED_LINES = 40;
// A line that tells what failed, in the usual test and check tools' words.
const FAILING = /✘|✖|×|\bfail(ed|ing|s|ure)?\b|\berror\b|\bnot ok\b/i;

// The checks for what the branch changed: each product with a changed file
// in its folder and a verify command.
export function checksFor(
  copy: string,
  available: Available,
  changed: string[],
): Check[] {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return [];
  return loaded.products.flatMap((product) => {
    const command = product.commands.verify;
    return touches(copy, product.folder, changed) && command
      ? [
          {
            name: product.name,
            folder: product.folder,
            command,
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
      return [{ ...check, command: check.recheck ?? check.command }];
    return touches(copy, check.folder, since) ? [check] : [];
  });
}

// The files changed since a commit, committed or not.
async function changedSince(copy: string, head: string): Promise<string[]> {
  const out = await run("git", ["-C", copy, "diff", "--name-only", head]);
  return out.split("\n").filter((line) => line.trim() !== "");
}

// The touched products that depend on a package neither their kit's
// libraries table nor their blueprint's names, said as a failed check; ""
// when there is none. With the base branch, only the packages the branch
// adds count: one the product had before is not this card's to settle.
export async function libraryReport(
  copy: string,
  available: Available,
  changed: string[],
  base?: string,
): Promise<string> {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return "";
  const reports = await Promise.all(
    loaded.products
      .filter((product) => touches(copy, product.folder, changed))
      .map(async (product) => {
        const kit = loaded.kits.find((one) => one.id === product.kit);
        const unnamed = unlistedPackagesOf(product.folder, kit?.rules ?? []);
        const had =
          base === undefined
            ? []
            : await packagesAt(copy, base, product.folder);
        const missing = unnamed.filter((name) => !had.includes(name));
        if (missing.length === 0) return "";
        const list = missing.map((name) => "- `" + name + "`").join("\n");
        return `### ${product.name}: libraries no table names\n\n${list}\n\nEach job has one library, named in the libraries table of the kit's conventions (\`npx software-factory rules ${product.id}\`). Use the library the table names for that job instead; when the job is not there, add a row with the job, the library and why to the product's \`BLUEPRINT.md\` under \`## Libraries\` (the same columns).`;
      }),
  );
  return reports.filter((report) => report !== "").join("\n\n");
}

// The packages a product depended on in the base branch; none when it had
// no package file there.
async function packagesAt(
  copy: string,
  base: string,
  folder: string,
): Promise<string[]> {
  const file = [...relative(copy, folder).split(sep), "package.json"]
    .filter((part) => part !== "")
    .join("/");
  try {
    const read = JSON.parse(
      await run("git", ["-C", copy, "show", `origin/${base}:${file}`]),
    ) as { dependencies?: Record<string, string> };
    return Object.keys(read.dependencies ?? {});
  } catch {
    return [];
  }
}

// The team's extensions the factory would refuse to load, said as a failed
// check, when the branch changed any; "" when it did not or all pass. The
// same checks run when the factory loads them, so a pull request never
// brings an extension that is then left out.
export function extensionsReport(
  copy: string,
  available: Available,
  changed: string[],
): string {
  const folder = `${FACTORY_FOLDER}/${TEAM_EXTENSIONS_FOLDER}/`;
  if (!changed.some((file) => file.startsWith(folder))) return "";
  const { problems } = readTeamExtensions(
    join(copy, FACTORY_FOLDER),
    available.extensions,
  );
  if (problems.length === 0) return "";
  const list = problems.map((problem) => `- ${problem}`).join("\n");
  return `### Your team's extensions: not loaded\n\n${list}\n\nThe factory leaves out an extension that fails these checks. Fix each one in its folder, following the extension guide (\`extension-guide.md\` in the factory skill's guides).`;
}

// The knowledge base's checks (its shape, its pages, its links), said as a
// failed check when it has faults: a pull request never leaves the team's
// knowledge base broken or out of shape. A project with no knowledge base
// yet gets one with the upgrade, not here.
export async function knowledgeReport(copy: string): Promise<string> {
  const root = join(copy, FACTORY_FOLDER);
  if (!existsSync(knowledgeBaseOf(root))) return "";
  const { faults } = await checkKnowledge(root);
  if (faults.length === 0) return "";
  const list = faults.map((fault) => `- ${fault}`).join("\n");
  return `### The knowledge base (docs/)\n\n${list}\n\nBring it in line with the implement and record-learnings skills and the knowledge base's own how-to (\`docs/how-to/maintain-the-knowledge-base.md\`).`;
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

function touches(copy: string, folder: string, changed: string[]): boolean {
  const inside = relative(copy, folder).split(sep).join("/");
  return changed.some((file) => inside === "" || file.startsWith(`${inside}/`));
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

// Runs the checks, each after its packages are there; never throws.
export async function runChecks(
  copy: string,
  checks: Check[],
  shell: Shell = realShell,
  onStep: (check: Check) => void = () => undefined,
): Promise<CheckOutcome> {
  const results: CheckResult[] = [];
  for (const check of checks) {
    onStep(check);
    const install = await installIfMissing(copy, check.folder, shell);
    results.push({
      ...check,
      ...(install.ok ? await shell(check.folder, check.command) : install),
    });
  }
  const failed = results.filter((r) => !r.ok);
  return {
    passed: failed.length === 0,
    report: reportOf(failed),
    failed: failed.map((r) => r.name),
  };
}

// `npm ci` in the folder with the lock file nearest to the product
// (its own, else the copy's top), when its packages are missing.
async function installIfMissing(copy: string, folder: string, shell: Shell) {
  const home = [folder, copy].find((f) =>
    existsSync(join(f, "package-lock.json")),
  );
  if (!home || existsSync(join(home, "node_modules")))
    return { ok: true, output: "" };
  return await shell(home, "npm ci");
}

function reportOf(failed: CheckResult[]): string {
  return failed
    .map((r) => {
      return `### ${r.name}: \`${r.command}\` failed\n\n\`\`\`\n${shownOutput(r.output)}\n\`\`\``;
    })
    .join("\n\n");
}

// What a failed check said: the lines that name what failed, then its last
// lines (a test tool's summary), without saying a line twice.
export function shownOutput(output: string): string {
  const lines = output.trimEnd().split("\n");
  const tail = lines.slice(-TAIL);
  const failing = lines
    .slice(0, -TAIL)
    .filter((line) => FAILING.test(line))
    .slice(0, FAILED_LINES);
  return [...failing, ...(failing.length > 0 ? ["…"] : []), ...tail].join("\n");
}

// A command in a folder, through the system's shell, with plain output.
export const realShell: Shell = (cwd, command) =>
  new Promise((resolve) => {
    const child = spawn(command, {
      cwd,
      shell: true,
      windowsHide: true,
      env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1", CI: "1" },
    });
    let output = "";
    // A time limit of its own: Node's `timeout` option keeps its timer when
    // the command cannot even start.
    const limit = setTimeout(() => {
      output += "\nStopped after an hour.";
      child.kill();
    }, HOUR);
    const done = (ok: boolean, more = "") => {
      clearTimeout(limit);
      resolve({ ok, output: output + more });
    };
    const collect = (chunk: Buffer) => {
      output += chunk.toString();
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    child.on("error", (error) => {
      done(false, `\n${error.message}`);
    });
    child.on("close", (code) => {
      done(code === 0);
    });
  });

// What fails, said on the card when the builder gives up.
export function failedChecksSection(report: string): string {
  return `## The checks fail

The factory ran the checks on this computer and gave the failures to the builder to fix, three rounds. These still fail, so this pull request is a **draft** until they pass: do not merge it yet.

${report}`;
}
