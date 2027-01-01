// What the project wrote down as decided since a date: the changes main got in
// its decision records, its shared memory, its feature pages and its lists of
// what must always work. The readiness check (readiness.ts) asks whether they
// have overtaken a card. Nothing changed: nothing, and no question.

import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { GIT } from "@software-factory/knowledge-base";

import { baseBranchOf } from "../base-branch.ts";
import { passedOver } from "../log/passed-over.ts";

const MUST_WORK = "## What must always work";
const WRITTEN = [
  ":(glob)**/BLUEPRINT.md",
  ":(glob)**/decisions/**/*.md",
  ":(glob)**/features/**/*.md",
  ":(glob)factory/memory/**/*.md",
];
// The newest changes come first: what is cut off is the oldest.
const MOST = 60_000;

const exec = promisify(execFile);

async function git(project: string, args: string[]): Promise<string> {
  const { stdout } = await exec(GIT, ["-C", project, ...args], {
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    timeout: 30_000,
    maxBuffer: 64 * 1024 * 1024,
  });
  return stdout;
}

const has = (project: string, ref: string) =>
  git(project, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]).then(
    () => true,
    () => false,
  );

// Main as the remote last had it and as it is here.
async function mainRefs(project: string): Promise<string[]> {
  const base = await baseBranchOf(project);
  const refs: string[] = [];
  for (const ref of [`origin/${base}`, base])
    if (await has(project, ref)) refs.push(ref);
  return refs.length > 0 ? refs : ["HEAD"];
}

// The pages that hold a list of what must always work: also a blueprint's
// part in a page of its own.
async function mustWorkPages(project: string, ref: string): Promise<string[]> {
  const found = await git(project, [
    "grep",
    "-l",
    "-F",
    MUST_WORK,
    ref,
    "--",
    "*.md",
  ]).catch(() => ""); // git grep answers 1 when nothing has it
  return found
    .split("\n")
    .filter(Boolean)
    .map((line) => line.slice(ref.length + 1));
}

// Empty when nothing was written since, or git cannot say (said in the log:
// the card then goes on unasked).
export async function writtenSince(
  project: string,
  since: string,
): Promise<string> {
  try {
    await git(project, ["rev-parse", "--git-dir"]);
    const refs = await mainRefs(project);
    const pages = await mustWorkPages(project, refs[0] ?? "HEAD");
    const changes = await git(project, [
      "log",
      "--first-parent",
      "--diff-merges=first-parent",
      `--since=${since}`,
      "--date=short",
      "--format=%nOn %cd: %s",
      "--patch",
      "--unified=2",
      "--no-color",
      "--no-ext-diff",
      ...refs,
      "--",
      ...WRITTEN,
      ...pages,
    ]);
    const said = changes.trim();
    return said.length > MOST
      ? `${said.slice(0, MOST)}\n[older changes left out]`
      : said;
  } catch (error) {
    passedOver(
      "Whether a newer decision overtook the card was not asked: git could not say what changed",
    )(error);
    return "";
  }
}
