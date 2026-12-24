// A card whose last run built it and passed the checks, and stopped only
// because GitHub did not answer while it was handed over (the card paused).
// The next job takes it, makes sure its branch is still the commit the
// checks passed on, and hands it over: it builds nothing again, and checks
// again only when main moved meanwhile.

import type { FlowLine } from "@software-factory/core";

import { branchOf } from "../../../cards/cards.ts";
import {
  passedBeforeStop,
  type PullRequestLeft,
  doubtsOf,
  pullRequestLeftBy,
  readRuns,
  stoppedAtStep,
} from "./build-runs.ts";
import { headOf } from "../../../push.ts";
import type { BoardCard } from "./decide.ts";
import { readNote } from "./protocol.ts";

// The line of that job: taking the card (it is in progress already), then
// handing it over, with the checks before it for a merge that finds main
// moved (the first round passes without running them: checks-step.ts). A line
// without a pull-request step stays as it is.
const HANDING = ["take", "checks", "pull-request", "proven", "merge"];
export function openingOnly(flow: FlowLine): FlowLine {
  const line = flow.line.filter((step) => HANDING.includes(step.id));
  return line.some((step) => step.id === "pull-request")
    ? {
        line,
        fixers: flow.fixers.filter((one) => one.fixes?.step === "checks"),
      }
    : flow;
}

// Nobody but the factory wrote on the card since its last note: the owner
// asked for nothing else, so what was built is what is opened.
function unchangedSinceLastNote(card: Pick<BoardCard, "thread">): boolean {
  const last = card.thread.findLastIndex((m) => readNote(m.body) !== null);
  return card.thread.slice(last + 1).every((m) => readNote(m.body) !== null);
}

// Whether only the pull request is left: the owner said nothing since, and
// the card's branch is still the commit the checks passed on.
export async function onlyPullRequestLeft(
  card: Pick<BoardCard, "number" | "thread">,
  left: PullRequestLeft | null,
  at: {
    build: () => Promise<{
      path: string;
      prepareSharedBranch: (branch: string) => Promise<void>;
      heldElsewhere: (branch: string) => Promise<string | null>;
    }>;
  },
): Promise<boolean> {
  if (left === null || !unchangedSinceLastNote(card)) return false;
  try {
    const copy = await at.build();
    const branch = branchOf(card.number);
    if ((await copy.heldElsewhere(branch)) !== null) return false;
    await copy.prepareSharedBranch(branch);
    return (await headOf(copy.path)) === left.head;
  } catch {
    // The whole line then, which reads the branch itself.
    return false;
  }
}

type Place = Parameters<typeof onlyPullRequestLeft>[2];

// What the card's last run (the runs file's; none: nothing) leaves for the
// job that follows: the steps it passed before it closed, and whether only
// the pull request is left, with the description it was to have, and the
// step it stopped at for the owner.
export async function earlierRun(
  file: string | undefined,
  card: Pick<BoardCard, "number" | "thread">,
  at: Place,
): Promise<{
  passedBefore: string[];
  opening: PullRequestLeft | null;
  stoppedAt: string | null;
  doubts: string[];
}> {
  const runs = file ? readRuns(file) : [];
  const left = pullRequestLeftBy(runs, card.number);
  return {
    passedBefore: passedBeforeStop(runs, card.number),
    opening: (await onlyPullRequestLeft(card, left, at)) ? left : null,
    stoppedAt: stoppedAtStep(runs, card.number),
    doubts: doubtsOf(runs, card.number),
  };
}
