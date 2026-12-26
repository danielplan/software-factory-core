// Who is in a group before it is tested (merge-group.ts): the cards with an
// open pull request, each one that clashes with main settled first.

import { branchOf } from "../../../cards/cards.ts";
import type { BoardCard } from "./decide.ts";
import { clashesWithMain, fetch } from "./group-copy.ts";
import { Held } from "./holds.ts";
import { type MergeParts, type MergeWatch, runMerge } from "./merge-run.ts";

// One merged already is Done; `done` gets the cards that are through.
export async function openOnly(
  { options }: MergeParts,
  cards: BoardCard[],
  done: number[],
): Promise<BoardCard[]> {
  const open: BoardCard[] = [];
  for (const card of cards) {
    const pr = await options.codeHost.find(branchOf(card.number));
    if (pr?.state === "OPEN") {
      open.push(card);
      continue;
    }
    if (pr?.state === "MERGED") await options.cards.move(card.number, "done");
    done.push(card.number);
  }
  return open;
}

// The card's working copy on its branch, made when this computer has none
// (merged by hand, built elsewhere): the group is put together in it.
export async function groupCopy({ options }: MergeParts, number: number) {
  const copy = await options.copies.build(number);
  await copy.prepareSharedBranch(branchOf(number));
  return copy;
}

// Each card that clashes with main is settled on its own branch.
export async function settleClashes(
  parts: MergeParts,
  on: MergeWatch,
  { members, done }: { members: BoardCard[]; done: number[] },
): Promise<{ members: BoardCard[] } | { retryAt: Date }> {
  const last = members.at(-1);
  if (!last) return { members };
  const copy = await groupCopy(parts, last.number);
  const base = await parts.options.codeHost.baseBranch();
  await fetch(copy.path);
  const stopIfAsked = () => {
    if (on.stopped()) throw new Held("Merge");
  };
  const ready: BoardCard[] = [];
  for (const card of members) {
    if (!(await clashesWithMain(copy.path, base, card.number))) {
      ready.push(card);
      continue;
    }
    stopIfAsked();
    const job = { number: card.number, merge: true, settle: true };
    const ran = await runMerge(parts, job, card, {
      ...on,
      onActivity: (line) => {
        on.onActivity(line, card.number);
      },
      phase: (phase, files) => {
        on.phase(phase, files, card.number);
      },
    });
    if (ran.retryAt) return { retryAt: ran.retryAt };
    if (ran.resolved) ready.push(card);
    else done.push(card.number);
    stopIfAsked();
  }
  return { members: ready };
}
