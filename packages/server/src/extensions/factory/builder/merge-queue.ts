// Merges and Resolves, one at a time, outside the builder's places: they run
// while the builder is switched off or waits to restart. What is asked is kept
// in a file beside the runs, so it carries on after a restart. Stop takes a
// job out of the line, or ends it at its next safe point, until the merge
// itself.

import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";

import type { MergePhase, Merging } from "../../../api-merging.ts";
import { Refused } from "../../../refused.ts";

export type MergeJob = { number: number; merge: boolean };

export type MergeRun = {
  // The job is at this step.
  phase: (phase: MergePhase, files?: number) => void;
  // Whether Stop was pressed.
  stopped: () => boolean;
};

export type MergeQueueOptions = {
  // Where the jobs are kept; none: not kept.
  file: string | undefined;
  // Runs one job; `retryAt` when it only waits (a usage limit).
  run: (job: MergeJob, on: MergeRun) => Promise<{ retryAt?: Date }>;
  // Ends the job's session and stops it at its next step (holds.ts).
  interrupt: (number: number) => void;
  onChange: () => void;
  now?: () => Date;
};

type Current = {
  job: MergeJob;
  phase: MergePhase;
  files?: number;
  stopped: boolean;
};

export class MergeQueue {
  private readonly options: MergeQueueOptions;
  private jobs: MergeJob[] = [];
  private current: Current | null = null;
  private timer: NodeJS.Timeout | null = null;
  private retryAt: Date | null = null;

  constructor(options: MergeQueueOptions) {
    this.options = options;
    this.jobs = read(options.file);
  }

  // Carries on with what was asked before a restart.
  resume(): void {
    this.pump();
  }

  // The board was read: a wait that is over ends now, as a build's does.
  wake(): void {
    if (!this.timer || !this.retryAt || this.now() < this.retryAt) return;
    this.stopWaiting();
    this.pump();
  }

  // Waits no more; a new start reads the file again.
  stopWaiting(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  // In line; asked again while it is there, nothing changes (but a Resolve
  // asked to merge now merges). The card it waits for, if any.
  add(number: number, merge: boolean): { after: number | null } {
    const there = this.jobs.find((job) => job.number === number);
    if (!there) this.jobs.push({ number, merge });
    else if (merge) there.merge = true;
    this.keep();
    const after = this.after(number);
    this.options.onChange();
    this.pump();
    return { after };
  }

  // Stop: out of the line, or the running job stops at its next safe point.
  stop(number: number): void {
    const current = this.current;
    if (current?.job.number === number) {
      if (current.phase === "merging")
        throw new Refused(`#${String(number)} is being merged right now.`);
      current.stopped = true;
      this.options.interrupt(number);
      return;
    }
    if (!this.has(number))
      throw new Refused(`#${String(number)} is not being merged.`);
    // Waiting for a limit to reset: the next one does not wait for it.
    if (this.jobs[0]?.number === number) this.stopWaiting();
    this.jobs = this.jobs.filter((job) => job.number !== number);
    this.keep();
    this.options.onChange();
    this.pump();
  }

  has(number: number): boolean {
    return this.jobs.some((job) => job.number === number);
  }

  // A job is in line (another merge waits behind it).
  busy(): boolean {
    return this.jobs.length > 0;
  }

  // A job runs, or is about to: a restart waits for it. Not one that waits
  // for a limit to reset: it is kept, and carries on after the restart.
  working(): boolean {
    return this.current !== null || (this.busy() && this.timer === null);
  }

  numbers(): number[] {
    return this.jobs.map((job) => job.number);
  }

  of(number: number): Merging | null {
    const job = this.jobs.find((one) => one.number === number);
    if (!job) return null;
    const resolve = !job.merge;
    const current = this.current;
    if (current?.job.number === number) {
      const { phase, files } = current;
      return { phase, resolve, ...(files ? { files } : {}) };
    }
    const after = this.after(number);
    return { phase: "waiting", resolve, ...(after ? { after } : {}) };
  }

  // The job before it in line.
  private after(number: number): number | null {
    const at = this.jobs.findIndex((job) => job.number === number);
    return this.jobs[at - 1]?.number ?? null;
  }

  private pump(): void {
    const job = this.jobs[0];
    if (!job || this.current || this.timer) return;
    const current: Current = { job, phase: "main", stopped: false };
    this.current = current;
    this.options.onChange();
    void this.options
      .run(job, {
        phase: (phase, files) => {
          current.phase = phase;
          if (files === undefined) delete current.files;
          else current.files = files;
          this.options.onChange();
        },
        stopped: () => current.stopped,
      })
      .catch(() => ({}))
      .then((ran) => {
        this.ended(current, "retryAt" in ran ? ran.retryAt : undefined);
      });
  }

  private ended(current: Current, retryAt: Date | undefined): void {
    this.current = null;
    if (retryAt && !current.stopped) {
      current.phase = "waiting";
      this.retryAt = retryAt;
      this.timer = setTimeout(
        () => {
          this.timer = null;
          this.pump();
        },
        Math.max(1000, retryAt.getTime() - this.now().getTime()),
      );
      this.timer.unref();
    } else {
      this.jobs = this.jobs.filter((job) => job !== current.job);
      this.keep();
    }
    this.options.onChange();
    this.pump();
  }

  private now(): Date {
    return this.options.now?.() ?? new Date();
  }

  private keep(): void {
    const { file } = this.options;
    if (!file) return;
    const pending = `${file}.${String(process.pid)}.pending`;
    writeFileSync(pending, JSON.stringify({ jobs: this.jobs }) + "\n");
    renameSync(pending, file);
  }
}

function read(file: string | undefined): MergeJob[] {
  if (!file || !existsSync(file)) return [];
  try {
    const kept = JSON.parse(readFileSync(file, "utf8")) as { jobs?: unknown };
    return Array.isArray(kept.jobs) ? (kept.jobs as MergeJob[]) : [];
  } catch {
    return [];
  }
}
