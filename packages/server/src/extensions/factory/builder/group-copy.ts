// The git work of a group tested together (merge-group.ts), in the working
// copy of one of its cards: the newest main, then each card's branch merged
// into it in the line's order, without moving any branch. Main later goes
// from the tested state straight to that commit, so it never holds only a part
// of a group.

import { run } from "@software-factory/core";

import { branchOf } from "../../../cards/cards.ts";
import { headOf } from "../../../push.ts";
import type { BoardCard } from "./decide.ts";

// Said in each merge commit of a group, to know one left on a branch.
const TOGETHER = "(tested together)";

export type Combined = {
  // Main as it was, and the commit with every card merged into it.
  main: string;
  head: string;
  // The cards in it, each with its branch's head and its merge commit.
  members: { card: BoardCard; head: string; commit: string }[];
};

const gitIn =
  (copy: string) =>
  (...args: string[]) =>
    run("git", ["-C", copy, ...args]);

export async function shaOf(copy: string, ref: string): Promise<string> {
  return (await gitIn(copy)("rev-parse", ref)).trim();
}

export async function fetch(copy: string): Promise<void> {
  await gitIn(copy)("fetch", "--quiet", "origin");
}

// Whether the card's pushed branch clashes with the newest main.
export async function clashesWithMain(
  copy: string,
  base: string,
  number: number,
): Promise<boolean> {
  try {
    await gitIn(copy)(
      "merge-tree",
      "--write-tree",
      `origin/${base}`,
      `origin/${branchOf(number)}`,
    );
    return false;
  } catch {
    return true;
  }
}

// The copy at the newest main with each card merged in, detached from any
// branch. A card that clashes with those before it is left out: it goes in a
// later round, where it is settled against the newer main.
export async function combine(
  copy: string,
  base: string,
  cards: BoardCard[],
): Promise<Combined> {
  const git = gitIn(copy);
  await git("merge", "--abort").catch(() => "");
  await git("checkout", "--quiet", "--detach", `origin/${base}`);
  const main = await headOf(copy);
  const members: Combined["members"] = [];
  for (const card of cards) {
    const branch = `origin/${branchOf(card.number)}`;
    const head = await ownHead(copy, branch);
    try {
      await git(
        "merge",
        "--quiet",
        "--no-ff",
        "-m",
        `Merge #${String(card.number)}: ${card.title} ${TOGETHER}`,
        head,
      );
    } catch {
      await git("merge", "--abort").catch(() => "");
      continue;
    }
    members.push({ card, head, commit: await headOf(copy) });
  }
  return { main, head: await headOf(copy), members };
}

// The card's own head: a group merge left on its branch (the computer
// stopped between pushing it and merging it) is not the card's work.
async function ownHead(copy: string, branch: string): Promise<string> {
  const subject = await gitIn(copy)("log", "-1", "--format=%s", branch);
  return await shaOf(
    copy,
    subject.trim().endsWith(TOGETHER) ? `${branch}^2` : branch,
  );
}

// Whether main, or a card's branch, moved since they were put together.
export async function movedOn(
  copy: string,
  base: string,
  combined: Combined,
): Promise<boolean> {
  await fetch(copy);
  if ((await shaOf(copy, `origin/${base}`)) !== combined.main) return true;
  for (const { card, head } of combined.members) {
    const branch = `origin/${branchOf(card.number)}`;
    if ((await ownHead(copy, branch)) !== head) return true;
  }
  return false;
}

// The copy back on its card's own branch.
export async function backToBranch(
  copy: string,
  number: number,
): Promise<void> {
  const git = gitIn(copy);
  await git("merge", "--abort").catch(() => "");
  await git("checkout", "--quiet", branchOf(number)).catch(() => "");
}
