// The build line's "Merge" step, its last: merges the card's pull request,
// only when all tests passed on exactly this code, with the newest main in it.
// Otherwise (another card merged first) the card goes back to the tests,
// which bring main in (walk.ts, at most MERGE_ROUNDS times, then Review).
// Cards ready together go one at a time. When another computer merged in
// between, so the merged code is not what was checked, a card says so;
// nothing is run again. A code host that cannot merge leaves the card in
// Review.

import { run } from "@software-factory/core";

import { branchOf } from "../../../cards/cards.ts";
import { MEMORY_PATH } from "../../../memory/files.ts";
import { headOf } from "../../../push.ts";
import { changedFiles } from "./checks.ts";
import {
  CHANGED_SINCE_TESTS,
  type HandOverCalls,
  linkedPage,
} from "./hand-over.ts";
import { codeOf } from "./kept.ts";
import type { LineTools } from "./line-tools.ts";
import { builtWords, uncheckedReason } from "./no-checks.ts";
import { readPage } from "./page.ts";
import { type ProvenTools, toReview } from "./proven-step.ts";
import { pageMark, reviewedIn } from "./review-note.ts";
import type { Outcome } from "./walk.ts";

export type MergeStepTools = ProvenTools &
  Pick<LineTools, "inMergeTurn" | "beforeMerge" | "handOff" | "changed">;

export const MAIN_MOVED = "Main moved on since the checks ran.";

export async function mergeCard(
  tools: MergeStepTools,
  calls: HandOverCalls,
): Promise<Outcome> {
  const { card, codeHost, at } = tools;
  const leave = async (why: string): Promise<Outcome> => {
    await toReview(tools, calls, why);
    return { kind: "end", to: "review" };
  };
  const merge = codeHost.merge;
  if (!merge) return await leave(`${codeHost.name} cannot merge it by itself`);
  const pr = await calls.call(() => codeHost.find(branchOf(card.number)));
  if (!pr) return await leave("There is no pull request to merge");
  const copy = (await at.build()).path;
  const base = await calls.call(() => codeHost.baseBranch());
  // A card says "every check passes" only when checks ran.
  const changed = await changedFiles(copy, base);
  const none = uncheckedReason(copy, tools.available, changed);
  const { says, advice } = builtWords(none);
  // A card whose build ends here while main moved (or another merge runs)
  // goes to the merge queue; a merge job goes back to the tests itself.
  const handedOff: Outcome = { kind: "end", to: "done" };
  const moved = (): Outcome =>
    tools.handOff?.(false) ? handedOff : { kind: "fail", report: MAIN_MOVED };
  return await tools.inMergeTurn(async () => {
    if (!(await holdsNewestMain(copy, base))) return moved();
    if ((await codeOf(copy)) !== tools.tested())
      return { kind: "fail", report: CHANGED_SINCE_TESTS };
    if (tools.handOff?.(true)) return handedOff;
    tools.beforeMerge?.();
    tools.onActivity("Merging the pull request");
    let commit: string;
    try {
      commit = await merge(pr.number);
    } catch (error) {
      if (!(await holdsNewestMain(copy, base))) return moved();
      const message = error instanceof Error ? error.message : String(error);
      return await leave(`${codeHost.name} did not merge it (${message})`);
    }
    const note = await comparedWithChecked(tools, copy, commit, pr.url);
    const kept = await keptPage(tools, copy);
    await calls.call(() => tools.cards.move(card.number, "done"));
    await calls.call(() =>
      tools.say(
        [
          `${says}. ${pr.url} is merged: Try it says it works, or you pressed Merge.${advice}`,
          tools.changed?.() ?? "",
          note,
          kept,
        ]
          .filter(Boolean)
          .join(" "),
        "merged",
      ),
    );
    return { kind: "end", to: "done" };
  });
}

// The page and Try it's word for the merged note: a card that merged by
// itself has no review note to keep them. Tried on another computer, or
// before this run, the word is the one Review said.
async function keptPage(
  { card, codeHost, word }: MergeStepTools,
  copy: string,
): Promise<string> {
  const page = await linkedPage(copy, card.number, codeHost);
  if (!page) return "";
  const said = word?.() ?? reviewedIn(card.thread)?.word ?? null;
  return pageMark({ page: readPage(page), word: said });
}

// Whether main has no commit the checked branch (`ref`) lacks.
export async function holdsNewestMain(
  copy: string,
  base: string,
  ref = "HEAD",
): Promise<boolean> {
  await run("git", ["-C", copy, "fetch", "--quiet", "origin"]);
  try {
    await run("git", [
      "-C",
      copy,
      "merge-base",
      "--is-ancestor",
      `origin/${base}`,
      ref,
    ]);
    return true;
  } catch {
    return await onlyMemory(copy, base, ref);
  }
}

// What main has that the branch lacks is the shared memory alone, which
// never holds a merge.
async function onlyMemory(
  copy: string,
  base: string,
  ref: string,
): Promise<boolean> {
  try {
    const changed = await run("git", [
      "-C",
      copy,
      "diff",
      "--name-only",
      `${ref}...origin/${base}`,
    ]);
    const files = changed.split("\n").filter(Boolean);
    return (
      files.length > 0 &&
      files.every((file) => file.startsWith(`${MEMORY_PATH}/`))
    );
  } catch {
    return false;
  }
}

// The code merged, compared with the code that was checked: when they
// differ, another merge came in between, and a card says so. Nothing is run
// and the card stays merged.
async function comparedWithChecked(
  tools: MergeStepTools,
  copy: string,
  commit: string,
  url: string,
): Promise<string> {
  const git = (...args: string[]) => run("git", ["-C", copy, ...args]);
  const checked = await headOf(copy);
  try {
    await git("fetch", "--quiet", "origin");
    const [merged, proven] = await Promise.all(
      [commit, checked].map((one) => codeOf(copy, one)),
    );
    if (merged === proven) return "";
  } catch {
    return "The merged code could not be compared with what was checked.";
  }
  const { cards, card } = tools;
  const made = await cards.create(
    `Check main: ${card.title}`,
    `#${String(card.number)} was merged (${url}), but another merge came in between, so the code on main (${commit}) is not the code its checks ran on (${checked}).\n\nRun the checks on main, and fix what fails.`,
    "backlog",
  );
  await cards.markStuck?.(made.number, true);
  return `Another merge came in between, so main is not exactly what was checked: #${String(made.number)} waits in **Backlog** to run the checks on it.`;
}
