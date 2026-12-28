// Who is in a group before it is tested (merge-group.ts): the cards with an
// open pull request, each one that clashes with main settled first.

import { branchOf } from "../../../cards/cards.ts";
import { afterMerge, leftOf } from "../../../cards/part-left.ts";
import type { Together } from "../../../code-host.ts";
import type { BoardCard } from "./decide.ts";
import { clashesWithMain, type Combined, fetch } from "./group-copy.ts";
import { Held } from "./holds.ts";
import type { PauseReason } from "./protocol.ts";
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
    if (pr?.state === "MERGED")
      await options.cards.move(card.number, afterMerge(leftOf(card.thread)));
    done.push(card.number);
  }
  return open;
}

// What the code host merges, and each card's pull request's page. Null when
// one is no longer open.
export async function openRequests(
  codeHost: MergeParts["options"]["codeHost"],
  combined: Combined,
): Promise<{
  requests: Together["requests"];
  urls: Map<number, string>;
} | null> {
  const requests: Together["requests"] = [];
  const urls = new Map<number, string>();
  for (const { card, commit } of combined.members) {
    const branch = branchOf(card.number);
    const pr = await codeHost.find(branch);
    if (pr?.state !== "OPEN") return null;
    requests.push({ number: pr.number, branch, commit });
    urls.set(card.number, pr.url);
  }
  return { requests, urls };
}

// The card's working copy on its branch, made when this computer has none
// (merged by hand, built elsewhere): the group is put together in it.
export async function groupCopy({ options }: MergeParts, number: number) {
  const copy = await options.copies.build(number);
  await copy.prepareSharedBranch(branchOf(number));
  return copy;
}

// Each card that clashes with main is settled on its own branch. Settling
// takes an agent minutes, so while others can go, it lets them go first
// (`later`), once: `waited` are the ones that did.
export async function settleClashes(
  parts: MergeParts,
  on: MergeWatch,
  {
    members,
    done,
    waited,
  }: { members: BoardCard[]; done: number[]; waited: number[] },
): Promise<
  | { members: BoardCard[]; later: number[] }
  | { retryAt: Date; paused?: PauseReason }
> {
  const last = members.at(-1);
  if (!last) return { members, later: [] };
  const copy = await groupCopy(parts, last.number);
  const base = await parts.options.codeHost.baseBranch();
  await fetch(copy.path);
  const stopIfAsked = () => {
    if (on.stopped()) throw new Held("Merge");
  };
  const ready: BoardCard[] = [];
  const clashing: BoardCard[] = [];
  for (const card of members)
    if (await clashesWithMain(copy.path, base, card.number))
      clashing.push(card);
    else ready.push(card);
  const waits = (card: BoardCard) =>
    ready.length > 0 && !waited.includes(card.number);
  const later = clashing.filter(waits).map((card) => card.number);
  for (const card of clashing.filter((one) => !later.includes(one.number))) {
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
    if (ran.retryAt)
      return {
        retryAt: ran.retryAt,
        ...(ran.paused ? { paused: ran.paused } : {}),
      };
    if (ran.resolved) ready.push(card);
    else done.push(card.number);
    stopIfAsked();
  }
  // In the line's order again.
  return { members: members.filter((one) => ready.includes(one)), later };
}
