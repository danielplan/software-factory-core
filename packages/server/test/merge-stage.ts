// The end of the build line, tried out: a code host that merges for real
// into the test's own origin, main moving while a card is built, and a card
// ready to be taken.

import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { run } from "@software-factory/core";

import { withPlan } from "../src/cards/cards.ts";
import type { Together } from "../src/code-host.ts";
import {
  type Kept,
  pretendClaude,
  pretendPullRequests,
} from "./builder-stage.ts";
import { isBuild } from "./step-prompts.ts";

export function aCard(...numbers: number[]): Map<number, Kept> {
  return new Map<number, Kept>(
    (numbers.length > 0 ? numbers : [2]).map((number) => [
      number,
      {
        title: `A greeting ${String(number)}`,
        stage: "todo",
        body: withPlan("Say hello.", "Add HELLO.md."),
        comments: [],
      },
    ]),
  );
}

// Implement writes a file of the card's own.
export const writesHello = (
  answer: (prompt: string) => string | null = () => null,
) =>
  pretendClaude((options) => {
    const card = /card-(\d+)$/.exec(options.cwd)?.[1] ?? "";
    const said = answer(options.prompt);
    if (isBuild(options.prompt))
      writeFileSync(join(options.cwd, "app", `HELLO-${card}.md`), "Hello");
    return said ?? "Added a greeting.\nSTATUS: done";
  });

async function cloneOfMain(folder: string) {
  const clone = mkdtempSync(join(tmpdir(), "main-"));
  await run("git", [
    "clone",
    "--quiet",
    "--branch",
    "main",
    join(folder, "origin.git"),
    clone,
  ]);
  return {
    clone,
    git: (...args: string[]) => run("git", ["-C", clone, ...args]),
  };
}

// Another card's work pushed to main.
let pushes = 0;
export async function mainMoves(
  folder: string,
  file = `OTHER-${String(++pushes)}.md`,
  text = "Another card",
): Promise<void> {
  const { clone, git } = await cloneOfMain(folder);
  writeFileSync(join(clone, file), text);
  await git("add", file);
  await git("commit", "--quiet", "-m", "Another card");
  await git("push", "--quiet", "origin", "main");
}

export async function onMain(folder: string, file: string): Promise<boolean> {
  const { clone } = await cloneOfMain(folder);
  return existsSync(join(clone, file));
}

// A code host that merges for real; `before` runs as each merge begins
// (another computer merging in between).
export function merging(
  folder: string,
  before: () => Promise<void> = () => Promise.resolve(),
) {
  const prs = pretendPullRequests();
  const merge = async (number: number) => {
    const pr = prs.made.find((one) => one.number === number);
    if (!pr) throw new Error("no such pull request");
    await before();
    const { git } = await cloneOfMain(folder);
    await git(
      "merge",
      "--quiet",
      "--no-ff",
      "-m",
      `Merge ${pr.branch}`,
      `origin/${pr.branch}`,
    );
    await git("push", "--quiet", "origin", "main");
    pr.state = "MERGED";
    return (await git("rev-parse", "HEAD")).trim();
  };
  // Several tested together: main goes straight to the tested commit.
  const together = {
    possible: () => Promise.resolve(true),
    merge: async (group: Together) => {
      await before();
      await run("git", [
        "-C",
        group.folder,
        "push",
        "--quiet",
        "--no-verify",
        "origin",
        `${group.head}:refs/heads/${group.base}`,
      ]);
      for (const one of group.requests) {
        const pr = prs.made.find((made) => made.number === one.number);
        if (pr) pr.state = "MERGED";
      }
    },
  };
  return { prs, codeHost: { ...prs.pullRequests, merge, together } };
}

// The products' checks: green unless `red` says otherwise; `then` runs as
// each one does (main moving while the checks run, say).
export function checksThat(
  then: (run: number) => Promise<void> = () => Promise.resolve(),
  red: (run: number) => boolean = () => false,
) {
  let runs = 0;
  return async (_cwd: string, command: string) => {
    if (command !== "npm test") return { ok: true, output: "" };
    const at = ++runs;
    await then(at);
    return { ok: !red(at), output: "1 test failed" };
  };
}

// A merge queue that only remembers what it was asked.
export function pretendQueue() {
  const added: { number: number; merge: boolean }[] = [];
  return {
    added,
    queue: {
      add: (number: number, merge: boolean) => {
        added.push({ number, merge });
        return { after: null };
      },
      busy: () => false,
      has: (number: number) => added.some((one) => one.number === number),
      stop: () => undefined,
      of: () => null,
    },
    take: () => Promise.resolve(),
  };
}
