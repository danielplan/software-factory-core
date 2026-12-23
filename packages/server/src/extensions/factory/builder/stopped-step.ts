// What a job writes down when its line stops or goes on to the pull request
// (jobs.ts).

import type { BuildRun, PullRequestLeft } from "./build-runs.ts";
import { Held } from "./holds.ts";
import { TakenOver } from "./owned.ts";
import { Paused } from "./usage-limit.ts";

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

// What the run before leaves for opening the pull request.
export function descriptionOf(left: PullRequestLeft | null) {
  if (left === null) return {};
  const { description, notProven } = left;
  return { description, ...(notProven ? { notProven } : {}) };
}

export function endStoppedStep(
  record: BuildRun | null,
  error: unknown,
  caught: unknown,
): void {
  if (error instanceof Held)
    record?.end("stopped", messageOf(caught), "owner-paused");
  else if (error instanceof Paused)
    record?.end("stopped", error.why, "transient");
  else if (error instanceof TakenOver)
    record?.end("stopped", error.message, "interrupted");
  else record?.end("failed", messageOf(caught), "failed");
}
