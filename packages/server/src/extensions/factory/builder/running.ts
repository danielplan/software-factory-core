// A job under way on a card, and how the Factory page shows it.

import type { Job } from "./decide.ts";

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

export function workingOf(one: Running) {
  return {
    number: one.job.number,
    title: one.title,
    what: WHAT[one.job.kind],
    activity: one.steps.at(-1) ?? null,
    steps: [...one.steps],
  };
}
