// A job under way on a card, and how the Factory page shows it.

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
};

const WHAT: Record<Job["kind"], string> = {
  build: "building",
};

// How many of a job's last steps are kept.
const STEPS = 40;

// A job wrote a line: it joins its steps, and its card's line is as now.
export function addStep(one: Running, line: string): ActivityView {
  one.steps = [...one.steps, line].slice(-STEPS);
  return activityOf(one);
}

// A job's latest step and its last steps: what the page takes on its own
// while the job runs.
function activityOf(one: Running): ActivityView {
  return {
    number: one.job.number,
    activity: one.steps.at(-1) ?? null,
    steps: [...one.steps],
  };
}

export function workingOf(one: Running) {
  return {
    ...activityOf(one),
    title: one.title,
    what: WHAT[one.job.kind],
  };
}

// A lane's jobs, the first started first.
export function inLane(
  running: ReadonlyMap<number, Running>,
  lane: Lane,
): Running[] {
  return [...running.values()].filter((one) => one.job.lane === lane);
}

// Whether the lane can take one more card (it takes at least one).
export function hasPlace(
  running: ReadonlyMap<number, Running>,
  lane: Lane,
  places: number,
): boolean {
  return inLane(running, lane).length < Math.max(1, places);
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
    activity: building?.steps.at(-1) ?? null,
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
