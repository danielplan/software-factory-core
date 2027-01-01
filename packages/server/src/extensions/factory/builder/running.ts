// A job under way on a card, and how the Factory page shows it.

import { MERGE_GOES_FIRST, MERGE_HOLD_OVER } from "@software-factory/core";

import type {
  ActivityView,
  BuilderView,
  CoachInCardsView,
} from "../../../api.ts";
import type { Job, Lane } from "./decide.ts";

// A job on a card.
export type Running = {
  job: Job;
  title: string;
  steps: string[];
  // The step it is on is the one that tries the card (Mimic).
  trying?: boolean;
  // Its checks are held back by a card being merged: the card says so.
  heldBack?: boolean;
};

const WHAT: Record<Job["kind"], string> = {
  build: "building",
};

// How many of a job's last steps are kept.
const STEPS = 40;

// A job starts on a card. `stepped` is told each step it goes on to: whether
// it is the one that tries the card, then `then` reads the board again.
export function startJob(
  running: Map<number, Running>,
  job: Job,
  title: string,
) {
  const one: Running = { job, title, steps: [] };
  running.set(job.number, one);
  const stepped = (then: () => void) => (step: string) => {
    one.trying = step === "check-feature";
    then();
  };
  return { running: one, stepped };
}

// A job wrote a line: it joins its steps, and its card's line is as now.
export function addStep(one: Running, line: string): ActivityView {
  if (line === MERGE_HOLD_OVER) {
    one.heldBack = false;
    return activityOf(one);
  }
  if (line === MERGE_GOES_FIRST) one.heldBack = true;
  one.steps = [...one.steps, line].slice(-STEPS);
  return activityOf(one);
}

// A job's line and its last steps: what the page takes on its own while the
// job runs. The line is the latest step, or while its checks are held back,
// that they are.
function activityOf(one: Running): ActivityView {
  return {
    number: one.job.number,
    activity: one.heldBack
      ? MERGE_GOES_FIRST
      : (one.steps.findLast((line) => line !== MERGE_GOES_FIRST) ?? null),
    steps: [...one.steps],
  };
}

export function workingOf(one: Running) {
  return {
    ...activityOf(one),
    title: one.title,
    what: WHAT[one.job.kind],
    ...(one.trying ? { trying: true } : {}),
  };
}

// A lane's jobs, the first started first.
export function inLane(
  running: ReadonlyMap<number, Running>,
  lane: Lane,
): Running[] {
  return [...running.values()].filter((one) => one.job.lane === lane);
}

// Whether the lane can take one more card (it takes at least one). Each card
// being mended (merge-mends.ts) holds one of the builder's places too.
export function hasPlace(
  running: ReadonlyMap<number, Running>,
  lane: Lane,
  { places, mending }: { places?: () => number; mending: number },
): boolean {
  const others = lane === "build" ? mending : 0;
  return inLane(running, lane).length + others < Math.max(1, places?.() ?? 1);
}

// What the Factory page says of the builder.
export function builderViewOf(
  running: ReadonlyMap<number, Running>,
  now: Pick<BuilderView, "on" | "problem" | "hold">,
): BuilderView {
  const [building, ...also] = inLane(running, "build");
  return {
    ...now,
    working: building ? workingOf(building) : null,
    also: also.map(workingOf),
    activity: building ? activityOf(building).activity : null,
    steps: building?.steps ?? [],
  };
}

// What the board says of the coach answering in the cards.
export function coachViewOf(
  running: ReadonlyMap<number, Running>,
  on: boolean,
): CoachInCardsView {
  const [first, ...also] = inLane(running, "chat");
  return {
    on,
    working: first?.job.number ?? null,
    also: also.map((one) => one.job.number),
    steps: first?.steps ?? [],
  };
}
