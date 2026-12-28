// Merges and Resolves, one job at a time, outside the builder's places: they
// run while the builder is switched off or waits to restart. When more than one
// card waits to be merged, they go as one group, tested together
// (merge-group.ts); a red group is dissolved and its cards go one by one. What
// is asked is kept in a file beside the runs, groups too, so it carries on
// after a restart. Stop takes a
// job out of the line, or ends it at its next safe point, until the merge
// itself. A stopped job runs once more, as stopped, beside the line: a card
// that merges by itself is still in In progress then, and is taken to Review
// before the builder may take it (it stays in the line until then).

import { renameSync, writeFileSync } from "node:fs";

import type { MergePhase, Merging } from "../../../api-merging.ts";
import { Refused } from "../../../refused.ts";
import {
  letGoFirst,
  numbersOf,
  readJobs,
  setGroup,
  shown,
} from "./merge-jobs.ts";
import * as log from "./merge-log.ts";
import type { GroupRan, MergeQueueOptions } from "./merge-options.ts";
import type { PauseReason } from "./protocol.ts";

export type { GroupRan };

export type MergeJob = {
  number: number;
  merge: boolean;
  stopped?: boolean;
  // The cards it is tested with, while they are.
  group?: number[];
  // The cards it was red with: it goes alone from then on.
  redWith?: number[];
  // Only its clash with main is settled, for a group (not kept).
  settle?: boolean;
  // It clashed with main and let the others go first, once.
  later?: boolean;
};

export type MergeRun = {
  // The job is at this step; in a group, `only` names the card it is about.
  phase: (phase: MergePhase, files?: number, only?: number) => void;
  // Whether Stop was pressed (in a group: on any of its cards, or on one).
  stopped: (number?: number) => boolean;
};

export type Ran = {
  retryAt?: Date;
  resolved?: boolean;
  // Why it waits.
  paused?: PauseReason;
};

export type Current = {
  jobs: MergeJob[];
  phase: MergePhase;
  only?: number;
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
  private paused: PauseReason | null = null;
  // The stopped jobs leaving their cards now.
  private readonly leaving = new Set<MergeJob>();
  // When one that could not may try again: never at once, or each reading of
  // the board it asks for would start it over.
  private readonly notBefore = new Map<MergeJob, number>();

  constructor(options: MergeQueueOptions) {
    this.options = options;
    this.jobs = readJobs(options.file);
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
    log.mergeLog(
      this.options.project,
      "merge.asked",
      number,
      merge ? "A merge was asked" : "A Resolve was asked",
    );
    this.options.onChange();
    this.pump();
    return { after };
  }

  // Stop: out of the line, or the running job stops at its next safe point.
  // Kept as stopped, so a restart does not take it up as a merge again.
  stop(number: number, why: string): void {
    const job = this.live(number);
    if (!job) {
      if (this.has(number)) return;
      throw new Refused(`#${String(number)} is not being merged.`);
    }
    const current = this.current?.jobs.includes(job) ? this.current : null;
    if (current?.phase === "merging")
      throw new Refused(`#${String(number)} is being merged right now.`);
    // Waiting for a limit to reset: the next one does not wait for it.
    if (!current && this.head() === job) this.stopWaiting();
    job.stopped = true;
    log.mergeLog(this.options.project, "merge.ended", number, why, "stopped");
    this.keep();
    if (current) {
      current.stopped = true;
      this.options.interrupt(number, why);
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
    const running = current?.jobs.find((job) => job.number === number);
    if (current && running) return shown(current, running);
    const job = this.live(number);
    if (!job) return null;
    const after = this.after(number);
    const download =
      this.timer !== null && this.paused === "download" && !after;
    return {
      phase: "waiting",
      ...(download ? { download } : {}),
      resolve: !job.merge,
      ...(job.redWith ? { redWith: job.redWith } : {}),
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
        !this.current?.jobs.includes(job) &&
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

  // The cards that go together from the head of the line: the group kept
  // with it, else every card waiting to be merged (but those red together
  // before). Only the head when there is no such group.
  private together(head: MergeJob): MergeJob[] {
    if (!this.options.runGroup || !head.merge || head.redWith) return [head];
    const kept = head.group;
    const members = this.jobs.filter(
      (job) =>
        !job.stopped &&
        job.merge &&
        !job.redWith &&
        (kept === undefined || kept.includes(job.number)),
    );
    return members.length > 1 ? members : [head];
  }

  private pump(): void {
    const head = this.head();
    if (!head || this.current || this.timer) return;
    const jobs = this.together(head);
    const current: Current = { jobs, phase: "main", stopped: false };
    this.current = current;
    this.keepGroup(jobs);
    this.options.onChange();
    const on: MergeRun = {
      phase: (phase, files, only) => {
        log.logPhase(this.options.project, jobs, only, phase);
        current.phase = phase;
        if (files === undefined) delete current.files;
        else current.files = files;
        if (only === undefined) delete current.only;
        else current.only = only;
        this.options.onChange();
      },
      stopped: (number) =>
        number === undefined
          ? current.stopped
          : jobs.some((job) => job.number === number && job.stopped === true),
    };
    const asked = { ...head };
    const run =
      jobs.length > 1 && this.options.runGroup
        ? this.options
            .runGroup(
              jobs.map((job) => ({ ...job })),
              on,
            )
            .catch(log.groupFailed(numbersOf(jobs)))
            .then((ran) => {
              this.groupEnded(current, ran);
            })
        : this.options
            .run(asked, on)
            .catch(log.jobFailed(asked.number))
            .then((ran) => {
              this.ended(current, head, asked, ran);
            });
    void run;
  }

  // A group is kept with its jobs, so it is the same one after a restart.
  private keepGroup(jobs: MergeJob[]): void {
    const group = jobs.length > 1 ? numbersOf(jobs) : undefined;
    for (const job of jobs) setGroup(job, group);
    this.keep();
  }

  private groupEnded(current: Current, ran: GroupRan): void {
    this.current = null;
    const { done, alone = [], later = [], red, retryAt } = ran;
    log.logGroup(this.options.project, current.jobs, done, alone);
    for (const job of current.jobs) {
      if (done.includes(job.number)) this.remove(job);
      // Stopped while the others ran: it leaves its card, alone.
      else if (job.stopped) this.leave(job);
      else if (alone.includes(job.number))
        job.redWith = red ? alone.filter((other) => other !== job.number) : [];
      if (!retryAt) setGroup(job, undefined);
    }
    this.jobs = letGoFirst(this.jobs, later);
    this.keep();
    if (retryAt) this.wait(current, retryAt, ran.paused);
    this.options.onChange();
    this.pump();
  }

  private ended(
    current: Current,
    job: MergeJob,
    asked: MergeJob,
    ran: Ran,
  ): void {
    const { retryAt } = ran;
    this.current = null;
    log.logTurn(this.options.project, job.number, retryAt);
    if (retryAt && current.stopped) this.leave(job);
    else if (retryAt) this.wait(current, retryAt, ran.paused);
    // Merge pressed while its Resolve ran: it runs again, as a merge.
    else if (!(ran.resolved && job.merge && !asked.merge && !job.stopped))
      this.remove(job);
    this.options.onChange();
    this.pump();
  }

  private wait(current: Current, retryAt: Date, why?: PauseReason): void {
    current.phase = "waiting";
    this.retryAt = retryAt;
    this.paused = why ?? null;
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
