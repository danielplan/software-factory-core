// What the merge queue (merge-queue.ts) is given.

import type { PauseReason } from "./protocol.ts";
import type { MergeJob, MergeRun, Ran } from "./merge-queue.ts";

// How a group ended: the cards that are through (merged, or out of the line),
// the ones that go alone now, red together (`red`) or because no group
// could be made of them, and those that clash and let the others go first
// (`later`). The others stay in line.
export type GroupRan = {
  done: number[];
  alone?: number[];
  later?: number[];
  red?: boolean;
  retryAt?: Date;
  paused?: PauseReason;
};

export type MergeQueueOptions = {
  // The project's name, for the log.
  project?: string;
  // Where the jobs are kept; none: not kept.
  file: string | undefined;
  // Runs one job; `retryAt` when it only waits (a usage limit), `resolved`
  // when a Resolve got through.
  run: (job: MergeJob, on: MergeRun) => Promise<Ran>;
  // Runs cards tested together, in the line's order; none: one by one.
  runGroup?: (jobs: MergeJob[], on: MergeRun) => Promise<GroupRan>;
  // Ends the job's session and stops it at its next step (holds.ts).
  interrupt: (number: number, why: string) => void;
  onChange: () => void;
  now?: () => Date;
};
