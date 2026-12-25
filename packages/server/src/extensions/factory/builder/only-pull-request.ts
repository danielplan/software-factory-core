// A card whose last run built it and passed the checks, and stopped only
// because GitHub did not answer while it was handed over (the card paused).
// The next job takes it, makes sure its branch is still the commit the
// checks passed on, and hands it over: it builds nothing again, and checks
// again only when main moved meanwhile.
// And what any next job keeps of the one before: what is finished already.

import type { FlowLine } from "@software-factory/core";

import { branchOf } from "../../../cards/cards.ts";
import {
  type CardRun,
  passedBeforeStop,
  type PullRequestLeft,
  doubtsOf,
  pullRequestLeftBy,
  readRuns,
  stoppedAtStep,
} from "./build-runs.ts";
import { headOf } from "../../../push.ts";
import type { BoardCard } from "./decide.ts";
import { codeOf, type Kept } from "./kept.ts";
import { readNote } from "./protocol.ts";

// The line of that job: taking the card (it is in progress already), then
// handing it over, with the checks before it for a merge that finds main
// moved (the first round passes without running them: checks-step.ts), and
// Try it for a product changed since it was tried (try-step.ts). A line
// without a pull-request step stays as it is.
const HANDING = [
  "take",
  "checks",
  "check-feature",
  "pull-request",
  "proven",
  "merge",
];
export function openingOnly(flow: FlowLine): FlowLine {
  const line = flow.line.filter((step) => HANDING.includes(step.id));
  return line.some((step) => step.id === "pull-request")
    ? {
        line,
        fixers: flow.fixers.filter((one) => one.fixes?.step === "checks"),
      }
    : flow;
}

// The line of a card that only takes in the newest main, with Try it after
// the tests when the card's line has it: it runs only for a changed product.
export function withTryIt(line: FlowLine, whole: FlowLine): FlowLine {
  const tryIt = whole.line.find((step) => step.id === "check-feature");
  const at = line.line.findIndex((step) => step.id === "checks") + 1;
  return tryIt && at > 0
    ? { ...line, line: line.line.toSpliced(at, 0, tryIt) }
    : line;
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

// Steps the line no longer has, each with where its card carries on.
const RETIRED = new Map([
  ["refactor", "checks"],
  ["record-learnings", "checks"],
]);
const AFTER_CHECK = new Set(["record-learnings", "checks"]);

// Whether a run of the line before 0.16.6 (it kept nothing) tried the card:
// it stopped after its feature check, or ended (in Review).
function triedBefore0166(
  last: CardRun | undefined,
  stopped: string | null,
): boolean {
  if (!last || last.kept) return false;
  const after =
    stopped === null ? Boolean(last.ended) : AFTER_CHECK.has(stopped);
  return (
    after &&
    last.steps.some(
      (one) => one.step === "check-feature" && one.outcome === "passed",
    )
  );
}

// What the card's last run kept; a run from before it was kept says what it
// can: the tests passed on the commit only the pull request was left for, and
// a run of the line before 0.16.6 stopped after its feature check tried it.
async function keptBy(
  last: CardRun | undefined,
  opening: PullRequestLeft | null,
  stopped: string | null,
  at: Place,
): Promise<Kept> {
  const kept: Kept = { ...last?.kept };
  if (opening && !kept.tested)
    kept.tested = await codeOf((await at.build()).path, opening.head);
  if (triedBefore0166(last, stopped))
    kept.tried = {
      at: await headOf((await at.build()).path),
      stale: false,
    };
  return kept;
}

// The step of today's line where a run that stopped carries on. Before 0.16.6
// (a run that kept nothing) the feature check came before the tests.
function carriesOnAt(
  stopped: string | null,
  last: CardRun | undefined,
): string | null {
  if (stopped === null) return null;
  if (stopped === "check-feature" && !last?.kept) return "checks";
  return RETIRED.get(stopped) ?? stopped;
}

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
  kept: Kept;
  // Whether the factory closed on the last job after Build had finished,
  // and nobody wrote on the card since.
  builtBefore: boolean;
}> {
  const runs = file ? readRuns(file) : [];
  const left = pullRequestLeftBy(runs, card.number);
  // A merge job's run says nothing about where a build carries on, but what
  // it tested counts.
  const last = runs.findLast((one) => one.card === card.number && !one.merge);
  const tested = runs.findLast((one) => one.card === card.number)?.kept?.tested;
  const opening = (await onlyPullRequestLeft(card, left, at)) ? left : null;
  const stopped = stoppedAtStep(runs, card.number);
  const passedBefore = passedBeforeStop(runs, card.number);
  const kept = await keptBy(last, opening, stopped, at);
  if (tested) kept.tested = tested;
  return {
    passedBefore,
    opening,
    stoppedAt: carriesOnAt(stopped, last),
    doubts: doubtsOf(runs, card.number),
    kept,
    builtBefore:
      last?.ended === null &&
      kept.built !== undefined &&
      unchangedSinceLastNote(card),
  };
}
