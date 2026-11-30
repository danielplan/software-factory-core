// A job under way on a card, at its lane's place (its working copy): its
// last steps in words, and where it is in its flow (jobs.ts says which step
// it is at), as the Factory page shows them.

import type { FlowAt, FlowStep } from "../../../api.ts";
import type { Job } from "./decide.ts";

export type Running = {
  job: Job;
  title: string;
  steps: string[];
  flow: FlowAt[];
  place: number;
};

const STEPS = 40;
const WHAT: Record<Job["kind"], string> = {
  build: "building",
  feedback: "answering the review of",
};

export function runningOf(job: Job, title: string, place: number): Running {
  return { job, title, steps: [], flow: [], place };
}

export function noteActivity(running: Running, line: string): void {
  running.steps = [...running.steps, line].slice(-STEPS);
}

export function noteStep(
  running: Running,
  step: FlowStep,
  round?: number,
  of?: number,
): void {
  running.flow = [
    ...running.flow,
    {
      step,
      round: round ?? null,
      of: round === undefined ? null : (of ?? null),
    },
  ];
}

export function workingOf(one: Running) {
  return {
    number: one.job.number,
    title: one.title,
    what: WHAT[one.job.kind],
    activity: one.steps.at(-1) ?? null,
    steps: [...one.steps],
    flow: [...one.flow],
  };
}
