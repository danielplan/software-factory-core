// A job under way on a card, and how the Factory page shows it.

import type { ActivityView } from "../../../api.ts";
import type { Job, Lane } from "./decide.ts";

// A job on a card, at its lane's place (its working copy).
export type Running = {
  job: Job;
  title: string;
  steps: string[];
  place: number;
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

// A lane's jobs, by place.
export function inLane(
  running: ReadonlyMap<number, Running>,
  lane: Lane,
): Running[] {
  return [...running.values()]
    .filter((one) => one.job.lane === lane)
    .sort((a, b) => a.place - b.place);
}

// The lane's first free place among its places (at least one), none when
// all are taken.
export function freePlace(
  running: ReadonlyMap<number, Running>,
  lane: Lane,
  places: number,
): number | null {
  const taken = new Set(inLane(running, lane).map((one) => one.place));
  for (let place = 1; place <= Math.max(1, places); place++)
    if (!taken.has(place)) return place;
  return null;
}
