// What the merge queue (merge-queue.ts) keeps in its file and shows on a card.

import { existsSync, readFileSync } from "node:fs";

import type { Merging } from "../../../api-merging.ts";
import type { Current, MergeJob } from "./merge-queue.ts";

export const numbersOf = (jobs: MergeJob[]) => jobs.map((job) => job.number);

export function setGroup(job: MergeJob, group: number[] | undefined): void {
  if (group) job.group = group;
  else delete job.group;
}

// The line with these at its end, each known to have waited (merge-group.ts).
export function letGoFirst(jobs: MergeJob[], later: number[]): MergeJob[] {
  const behind = jobs.filter((job) => later.includes(job.number));
  for (const job of behind) job.later = true;
  return [...jobs.filter((job) => !behind.includes(job)), ...behind];
}

// What a running job's card shows.
export function shown(current: Current, job: MergeJob): Merging {
  const others = numbersOf(current.jobs).filter((one) => one !== job.number);
  const { phase, files, only } = current;
  const resolve = !job.merge;
  // Settling one card's clash, the others wait for it.
  if (only !== undefined && only !== job.number)
    return { phase: "waiting", resolve, after: only };
  return {
    phase,
    resolve,
    ...(files ? { files } : {}),
    ...(others.length > 0 ? { with: others } : {}),
    ...(job.redWith?.length ? { redWith: job.redWith } : {}),
  };
}

export function readJobs(file: string | undefined): MergeJob[] {
  if (!file || !existsSync(file)) return [];
  try {
    const kept = JSON.parse(readFileSync(file, "utf8")) as { jobs?: unknown };
    return Array.isArray(kept.jobs) ? (kept.jobs as MergeJob[]) : [];
  } catch {
    return [];
  }
}
