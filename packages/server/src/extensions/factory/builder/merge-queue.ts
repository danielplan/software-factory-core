// Merges and Resolves, one at a time, outside the builder's places: they run
// while the builder is switched off or waits to restart. What is asked is kept
// in a file beside the runs, so it carries on after a restart. Stop takes a
// job out of the line, or ends it at its next safe point, until the merge
// itself. A stopped job runs once more, as stopped, beside the line: a card
// that merges by itself is still in In progress then, and is taken to Review
// before the builder may take it (it stays in the line until then).

import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";

import type { MergePhase, Merging } from "../../../api-merging.ts";
import { Refused } from "../../../refused.ts";

export type MergeJob = { number: number; merge: boolean; stopped?: boolean };

export type MergeRun = {
  // The job is at this step.
  phase: (phase: MergePhase, files?: number) => void;
  // Whether Stop was pressed.
  stopped: () => boolean;
};

export type Ran = { retryAt?: Date; resolved?: boolean };

export type MergeQueueOptions = {
  // Where the jobs are kept; none: not kept.
  file: string | undefined;
  // Runs one job; `retryAt` when it only waits (a usage limit), `resolved`
  // when a Resolve got through.
  run: (job: MergeJob, on: MergeRun) => Promise<Ran>;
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

// How soon a stopped job that could not leave its card tries again.
const LEAVE_AGAIN_MS = 30_000;

export class MergeQueue {
  private readonly options: MergeQueueOptions;
  private jobs: MergeJob[] = [];
  private current: Current | null = null;
  private timer: NodeJS.Timeout | null = null;
  private retryAt: Date | null = null;
  // The stopped jobs leaving their cards now.
  private readonly leaving = new Set<MergeJob>();
  // When one that could not may try again: never at once, or each reading of
  // the board it asks for would start it over.
  private readonly notBefore = new Map<MergeJob, number>();

  constructor(options: MergeQueueOptions) {
    this.options = options;
    this.jobs = read(options.file);
  }

  // Carries on with what was asked before a restart.
  resume(): void {
    this.leaveStopped();
    this.pump();
  }

  // The board was read: a wait that is over ends now, as a build's does.
  wake(): void {
    this.leaveStopped();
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
    const there = this.live(number);
    if (!there) {
      // In place of a stopped one that has not left yet.
      this.jobs = this.jobs.filter((job) => job.number !== number);
      this.jobs.push({ number, merge });
    } else if (merge) there.merge = true;
    this.keep();
    const after = this.after(number);
    this.options.onChange();
    this.pump();
    return { after };
  }

  // Stop: out of the line, or the running job stops at its next safe point.
  // Kept as stopped, so a restart does not take it up as a merge again.
  stop(number: number): void {
    const job = this.live(number);
    if (!job) {
      if (this.has(number)) return;
      throw new Refused(`#${String(number)} is not being merged.`);
    }
    const current = this.current?.job === job ? this.current : null;
    if (current?.phase === "merging")
      throw new Refused(`#${String(number)} is being merged right now.`);
    // Waiting for a limit to reset: the next one does not wait for it.
    if (!current && this.head() === job) this.stopWaiting();
    job.stopped = true;
    this.keep();
    if (current) {
      current.stopped = true;
      this.options.interrupt(number);
      return;
    }
    this.leave(job);
    this.options.onChange();
    this.pump();
  }

  has(number: number): boolean {
    return this.jobs.some((job) => job.number === number);
  }

  // A job is in line (another merge waits behind it).
  busy(): boolean {
    return this.head() !== undefined;
  }

  // A job runs, or is about to: a restart waits for it. Not one that waits
  // for a limit to reset: it is kept, and carries on after the restart.
  working(): boolean {
    if (this.current !== null || this.leaving.size > 0) return true;
    return this.busy() && this.timer === null;
  }

  numbers(): number[] {
    return this.jobs.map((job) => job.number);
  }

  of(number: number): Merging | null {
    const current = this.current;
    if (current?.job.number === number) {
      const { phase, files, job } = current;
      return { phase, resolve: !job.merge, ...(files ? { files } : {}) };
    }
    const job = this.live(number);
    if (!job) return null;
    const after = this.after(number);
    return {
      phase: "waiting",
      resolve: !job.merge,
      ...(after ? { after } : {}),
    };
  }

  // The card's job that is not stopped.
  private live(number: number): MergeJob | undefined {
    return this.jobs.find((job) => job.number === number && !job.stopped);
  }

  private head(): MergeJob | undefined {
    return this.jobs.find((job) => !job.stopped);
  }

  // The job before it in line.
  private after(number: number): number | null {
    const line = this.jobs.filter((job) => !job.stopped);
    const at = line.findIndex((job) => job.number === number);
    return line[at - 1]?.number ?? null;
  }

  private leaveStopped(): void {
    for (const job of this.jobs)
      if (
        job.stopped &&
        this.current?.job !== job &&
        this.now().getTime() >= (this.notBefore.get(job) ?? 0)
      )
        this.leave(job);
  }

  // A stopped job leaves its card. When that fails, or has to wait, the job
  // stays, and a later reading of the board tries again.
  private leave(job: MergeJob): void {
    if (this.leaving.has(job)) return;
    this.leaving.add(job);
    void this.options
      .run({ ...job }, { phase: () => {}, stopped: () => true })
      .then(
        (ran) => {
          if (ran.retryAt) this.notBefore.set(job, ran.retryAt.getTime());
          else this.remove(job);
        },
        () => {
          this.notBefore.set(job, this.now().getTime() + LEAVE_AGAIN_MS);
        },
      )
      .finally(() => {
        this.leaving.delete(job);
        this.options.onChange();
        this.pump();
      });
  }

  private remove(job: MergeJob): void {
    this.notBefore.delete(job);
    this.jobs = this.jobs.filter((one) => one !== job);
    this.keep();
  }

  private pump(): void {
    const job = this.head();
    if (!job || this.current || this.timer) return;
    const current: Current = { job, phase: "main", stopped: false };
    this.current = current;
    this.options.onChange();
    const asked = { ...job };
    void this.options
      .run(asked, {
        phase: (phase, files) => {
          current.phase = phase;
          if (files === undefined) delete current.files;
          else current.files = files;
          this.options.onChange();
        },
        stopped: () => current.stopped,
      })
      .catch((): Ran => ({}))
      .then((ran) => {
        this.ended(current, asked, ran);
      });
  }

  private ended(current: Current, asked: MergeJob, ran: Ran): void {
    const { job } = current;
    const { retryAt } = ran;
    this.current = null;
    if (retryAt && current.stopped) this.leave(job);
    else if (retryAt) this.wait(current, retryAt);
    // Merge pressed while its Resolve ran: it runs again, as a merge.
    else if (!(ran.resolved && job.merge && !asked.merge && !job.stopped))
      this.remove(job);
    this.options.onChange();
    this.pump();
  }

  private wait(current: Current, retryAt: Date): void {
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
