// Merge on green (decision 0022): when the team chose it, the builder merges
// its own pull request as soon as every check passes, instead of leaving it
// in Review. It then checks main again, at the commit that merged it, with
// the checks of the products the card changed. When main fails there, it
// takes the change back out through a pull request of its own (merged at
// once, so the release notes list both), and makes a new card in Backlog,
// marked stuck, with what failed; and a signal, when Signals is installed.
// The merged card stays in Done: its pull request is merged, so the board's
// rules keep it there. When the merge fails because main moved on while the
// card was built (cards built side by side, one merged first), the card goes
// back to To do to be built again on the newest main, at most MERGE_AGAIN
// times; any other refusal leaves it for review.

import type { Available, KobbleSignal } from "@software-factory/core";
import { run } from "@software-factory/core";

import type { Cards } from "../../../cards/cards.ts";
import type { CodeHost } from "../../../code-host.ts";
import { gigabytes } from "../../../disk-room.ts";
import type { NewSignal } from "../../../plugs/signals.ts";
import { pushBranch, pushProblem } from "./branches.ts";
import { checksFor, runChecks, type Shell } from "./checks.ts";
import { WAITING_TURN } from "./checks-turn.ts";
import type { BoardCard } from "./decide.ts";
import {
  type Disk,
  DISK_RERUNS,
  DISK_WAIT_MS,
  waitForRoom,
} from "./disk-pause.ts";
import { builtWords, uncheckedReason } from "./no-checks.ts";
import { markComment, type Note, readNote } from "./protocol.ts";

// How many times a card goes back to be built again on the newest main
// before its pull request is left for review.
export const MERGE_AGAIN = 2;

export type MergeTools = {
  card: Pick<BoardCard, "number" | "title" | "url"> &
    Partial<Pick<BoardCard, "thread">>;
  cards: Cards;
  codeHost: CodeHost;
  available: Available;
  // The card's working copy, and the files its branch changed.
  copy: string;
  changed: string[];
  shell?: Shell;
  onActivity: (line: string) => void;
  say: (text: string, note: Note) => Promise<void>;
  // Signals' report, when it is installed.
  signals?: () => { report: (signals: NewSignal[]) => KobbleSignal[] } | null;
  now?: () => Date;
  room?: NonNullable<Disk["room"]>;
  full?: NonNullable<Disk["full"]>;
  wait?: (ms: number) => Promise<void>;
};

// The branch a merged card's change is taken back out on.
export function revertBranchOf(number: number): string {
  return `factory/revert-${String(number)}`;
}

// Merges the card's pull request and checks main after it; what happened,
// in a word.
export async function mergeOnGreen(
  tools: MergeTools,
  pullRequest: { number: number; url: string },
): Promise<"merged" | "reverted" | "left" | "again"> {
  const { card, codeHost } = tools;
  const merge = codeHost.merge;
  // What the card says of the checks: that none ran, when none did.
  const none = uncheckedReason(tools.copy, tools.available, tools.changed);
  if (!merge)
    return await leaveForReview(
      tools,
      pullRequest,
      `${codeHost.name} cannot merge it by itself`,
      none,
    );
  // Not merged while main could not be checked after it: the card waits.
  await waitForRoom(tools);
  tools.onActivity("Merging the pull request");
  let commit: string;
  try {
    commit = await merge(pullRequest.number);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if ((await mainMovedOn(tools.copy)) && timesAgain(tools.card) < MERGE_AGAIN)
      return await buildAgain(tools, pullRequest, message, none);
    return await leaveForReview(
      tools,
      pullRequest,
      `${codeHost.name} did not merge it (${message})`,
      none,
    );
  }
  await tools.cards.move(card.number, "done");
  tools.onActivity("Checking main after the merge");
  const failed = await checkMainWithRoom(tools, commit);
  if (failed === null) {
    const { advice } = builtWords(none);
    await tools.say(
      none === null
        ? `Built, every check passes, and ${pullRequest.url} is merged: the team chose to merge on green. Main passes its checks after it.`
        : `Built, and ${pullRequest.url} is merged: the team chose to merge on green. No checks ran (${none}), so nothing was checked before the merge or on main after it.${advice}`,
      "merged",
    );
    return "merged";
  }
  await takeBackOut(tools, pullRequest, commit, failed);
  return "reverted";
}

// Whether main has commits the card's branch does not: another card merged
// while this one was built.
async function mainMovedOn(copy: string): Promise<boolean> {
  try {
    await run("git", ["-C", copy, "fetch", "--quiet", "origin"]);
    await run("git", [
      "-C",
      copy,
      "merge-base",
      "--is-ancestor",
      "origin/main",
      "HEAD",
    ]);
    return false;
  } catch {
    return true;
  }
}

// How many times the card already went back to be built again.
function timesAgain(card: MergeTools["card"]): number {
  return (card.thread ?? []).filter(
    (message) => readNote(message.body) === "merge-again",
  ).length;
}

// The card goes back to To do, to be built again on the newest main.
async function buildAgain(
  tools: MergeTools,
  pullRequest: { url: string },
  why: string,
  none: string | null,
): Promise<"again"> {
  const { says, then } = builtWords(none, "passed");
  await tools.say(
    `${says}, ${then} ${pullRequest.url} could not be merged: main moved on while it was built (${why}). It goes back to be built again on the newest main.`,
    "merge-again",
  );
  await tools.cards.move(tools.card.number, "todo");
  return "again";
}

// The pull request waits in Review, as without merge on green, with why it
// was not merged.
async function leaveForReview(
  tools: MergeTools,
  pullRequest: { url: string },
  why: string,
  none: string | null,
): Promise<"left"> {
  const { says, advice } = builtWords(none);
  await tools.say(
    `${says}: ${pullRequest.url} is ready for your review. ${why}, so it waits for you.${advice}`,
    "review-ready",
  );
  await tools.cards.move(tools.card.number, "review");
  return "left";
}

// Main after the merge, never judged on a full disk. The card is merged by
// now, so the job itself waits for room, and checks main again.
async function checkMainWithRoom(
  tools: MergeTools,
  commit: string,
): Promise<string | null> {
  for (let n = 0; ; n++) {
    await untilRoom(tools);
    try {
      const failed = await checkMainAt(tools, commit);
      if (failed === null || !tools.full?.() || n >= DISK_RERUNS) return failed;
    } catch (error) {
      if (!tools.full?.() || n >= DISK_RERUNS) throw error;
    }
  }
}

async function untilRoom(tools: MergeTools): Promise<void> {
  const wait =
    tools.wait ??
    ((ms: number) => new Promise<void>((done) => setTimeout(done, ms)));
  let said = false;
  for (;;) {
    const free = await tools.room?.();
    if (free === null || free === undefined) return;
    if (!said)
      await tools.say(
        `Merged. Waiting for room on the disk to check main: ${gigabytes(free)} is free. The factory carries on by itself once there is room.`,
        "progress",
      );
    said = true;
    await wait(DISK_WAIT_MS);
  }
}

// Main at the commit that merged the card, checked like the card was: the
// report of what fails, null when it passes.
async function checkMainAt(
  tools: MergeTools,
  commit: string,
): Promise<string | null> {
  const git = (...args: string[]) => run("git", ["-C", tools.copy, ...args]);
  await git("fetch", "--quiet", "origin");
  await git("checkout", "--quiet", "--force", "--detach", commit);
  const ran = await runChecks(
    tools.copy,
    checksFor(tools.copy, tools.available, tools.changed),
    tools.shell,
    (check) => {
      tools.onActivity(`Checking ${check.name} on main: ${check.command}`);
    },
    () => {
      tools.onActivity(WAITING_TURN);
    },
  );
  return ran.passed ? null : ran.report;
}

// The change taken back out of main through a pull request of its own,
// merged at once; a new stuck card says why, and a signal when Signals is
// there. When the change cannot be taken out, the card says main needs a
// person.
async function takeBackOut(
  tools: MergeTools,
  pullRequest: { number: number; url: string },
  commit: string,
  report: string,
): Promise<void> {
  const { card, cards, codeHost } = tools;
  const why = `Main fails its checks after ${pullRequest.url} was merged:\n\n${report}`;
  let undone: string;
  try {
    undone = await revert(tools, commit, report);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await tools.say(
      `${why}\n\nThe factory could not take the change back out (${message}). Main needs a person now.`,
      "failed",
    );
    reportSignal(tools, `${why}\n\nIt could not be taken back out.`);
    return;
  }
  const again = await cards.create(
    `Again: ${card.title}`,
    `#${String(card.number)} was merged on green, but main failed its checks after it, so the change was taken back out (${undone}).\n\nBuild it again so that main passes. The earlier work is on the branch \`factory/issue-${String(card.number)}\`.\n\n${why}`,
    "backlog",
  );
  await cards.markStuck?.(again.number, true);
  await tools.say(
    `${why}\n\nThe change is taken back out (${undone}), and #${String(again.number)} waits in **Backlog** to build it again: move it to **To do** when it should.`,
    "failed",
  );
  reportSignal(
    tools,
    `${why}\n\nTaken back out; #${String(again.number)} builds it again.`,
  );
  await codeHost.comment(
    pullRequest.number,
    markComment(
      `Taken back out in ${undone}: main failed its checks after this.`,
      "failed",
    ),
  );
}

// A pull request that takes the merge back out, merged at once; its address.
async function revert(
  tools: MergeTools,
  commit: string,
  report: string,
): Promise<string> {
  const { card, codeHost } = tools;
  const merge = codeHost.merge;
  if (!merge) throw new Error(`${codeHost.name} cannot merge`);
  const git = (...args: string[]) => run("git", ["-C", tools.copy, ...args]);
  const branch = revertBranchOf(card.number);
  await git(
    "checkout",
    "--quiet",
    "--force",
    "-B",
    branch,
    `origin/${await codeHost.baseBranch()}`,
  );
  const parents =
    (await git("rev-list", "--parents", "-n", "1", commit)).trim().split(" ")
      .length - 1;
  await git("revert", "--no-edit", ...(parents > 1 ? ["-m", "1"] : []), commit);
  const refused = await pushBranch(tools.copy, branch);
  if (refused !== null) throw new Error(pushProblem(refused));
  const made = await codeHost.open({
    branch,
    base: await codeHost.baseBranch(),
    title: `Take back out: ${card.title}`,
    body: `Main failed its checks after #${String(card.number)} was merged on green, so this takes the change back out.\n\n${report}`,
    draft: false,
  });
  await merge(made.number);
  return made.url;
}

function reportSignal(tools: MergeTools, text: string): void {
  const signals = tools.signals?.();
  if (!signals) return;
  signals.report([
    {
      type: "bug",
      source: "errors",
      sourceId: `merge-on-green:${String(tools.card.number)}`,
      customer: null,
      persona: null,
      at: (tools.now?.() ?? new Date()).toISOString(),
      text: `${tools.card.title}: ${text}`,
      status: "new",
      to: null,
    },
  ]);
}
