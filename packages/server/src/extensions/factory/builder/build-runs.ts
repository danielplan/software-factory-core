// What the builder did on each card's build line, step by step: the run
// records behind a card's path ("How it builds" with the card) and the
// failures over the last runs. Kept on this computer, next to the builder's
// working copies (build-runs.json); a run is the walk
// of one job (walk.ts).

import { randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

import { currentRun } from "@software-factory/core";

import type { KobbleEnd } from "../../../log/life.ts";
import type { Kept } from "./kept.ts";
import { runDiagnostic, runNote } from "./run-diagnostic.ts";
import { withRunsLock } from "./run-lock.ts";
import { keptPart, type PartKind, type StepPart } from "./run-parts.ts";

export type StepOutcome = "now" | "passed" | "failed" | "stopped";

export const RUN_REASONS = [
  "owner-decision",
  "environment",
  "proof",
  "proof-tooling",
  "check-failed",
  "transient",
  "exhausted",
  "interrupted",
  "owner-paused",
  "failed",
  "unknown",
] as const;
export type RunReason = (typeof RUN_REASONS)[number];

export type StepRun = {
  step: string;
  outcome: StepOutcome;
  // When it started, and when it ended (none while it runs).
  at: string;
  ended?: string;
  // What it found (a failure's report, why it stopped), short.
  note: string | null;
  reason?: RunReason;
  parts?: StepPart[];
  // What was still running when it ended, and was stopped (step-closing.ts).
  stopped?: Stopped;
};

export type Stopped = {
  // The names of the programs.
  programs: string[];
  // Whether an agent's session itself was still running.
  session: boolean;
  // Whether the copy held work not committed.
  changes: boolean;
  // The last thing the step was seen doing.
  last?: string | null;
  // Left by an earlier Kobble and stopped when this one started.
  before?: string[];
};

// What a run that stopped at opening the pull request (GitHub did not
// answer) leaves for the next one: the commit the checks passed on. Only
// opening it is left to do.
export type PullRequestLeft = { head: string };

export type CardRun = {
  card: number;
  id?: string;
  retryOf?: string;
  worker?: string;
  resumedBy?: "owner-answer" | "retry-requested" | "automatic";
  responded?: { at: string; kind: "owner-answer" | "retry-requested" };
  started: string;
  ended: string | null;
  steps: StepRun[];
  pullRequestLeft?: PullRequestLeft;
  // What is finished already (kept.ts), carried on to the next run.
  kept?: Kept;
  // A merge job's run (merge-run.ts): it says nothing about where the card's
  // build carries on.
  merge?: boolean;
  // Its agent sessions are noted, so a step without one had no agent. Older
  // runs lack this and claim nothing.
  agentsNoted?: boolean;
  // The start of Kobble that ran it (log/life.ts).
  kobble?: string;
  // Closed by the next start, as its own ended with the run open.
  cutOff?: CutOff;
};

export type CutOff = { at: string; cause: KobbleEnd["cause"] };

export const RUN_HISTORY_DAYS = 30;
const HISTORY_AGE = RUN_HISTORY_DAYS * 24 * 60 * 60_000;
// Bound disk use on a busy installation. Recovery checkpoints are kept
// separately from the visible history cutoff.
const MAX_HISTORY = 5000;
const FILE = "build-runs.json";

// The step a stopped card is lit on comes from here, not from its comments: a
// made-up card needs its runs written here too, the last one `stopped`.
export const runsFileIn = (copies: string) => join(copies, FILE);

// The runs kept in the file, oldest first; none when there is no file yet
// or it is not one.
export function readRuns(file: string): CardRun[] {
  if (!existsSync(file)) return [];
  try {
    const read = JSON.parse(readFileSync(file, "utf8")) as { runs?: unknown };
    return Array.isArray(read.runs) ? (read.runs as CardRun[]) : [];
  } catch {
    return [];
  }
}

export function runId(run: CardRun): string {
  return run.id ?? [run.card, run.started].join("@");
}

export function recentRuns(runs: CardRun[], now: Date): CardRun[] {
  const cutoff = now.getTime() - HISTORY_AGE;
  return runs.filter((run) => Date.parse(run.started) >= cutoff);
}

function retained(runs: CardRun[], now: Date): CardRun[] {
  const recent = new Set(recentRuns(runs, now).slice(-MAX_HISTORY));
  const latest = new Map(runs.map((run) => [run.card, run]));
  return runs.filter(
    (run) =>
      recent.has(run) || (latest.get(run.card) === run && needsCheckpoint(run)),
  );
}

function needsCheckpoint(run: CardRun): boolean {
  return (
    run.ended === null ||
    Boolean(run.cutOff) ||
    Boolean(run.pullRequestLeft) ||
    run.steps.at(-1)?.outcome === "stopped"
  );
}

export function saveRuns(file: string, runs: CardRun[], now: Date): void {
  mkdirSync(dirname(file), { recursive: true });
  const pending = `${file}.${String(process.pid)}.pending`;
  writeFileSync(pending, JSON.stringify({ runs: retained(runs, now) }) + "\n", {
    mode: 0o600,
  });
  renameSync(pending, file);
}

export function recordRunResponse(
  file: string,
  card: number,
  kind: NonNullable<CardRun["responded"]>["kind"],
  now: Date,
): void {
  withRunsLock(file, () => {
    const runs = readRuns(file);
    const last = runs.findLast((run) => run.card === card);
    if (!last) return;
    last.responded = { at: now.toISOString(), kind };
    saveRuns(file, runs, now);
  });
}

// One job's run, written as it goes.
export class BuildRun {
  private readonly file: string;
  private readonly run: CardRun;
  private readonly now: () => Date;
  // The last line of the step that is on.
  private line: string | null = null;

  constructor(
    file: string,
    card: number,
    now: () => Date = () => new Date(),
    worker?: string,
    kind?: "merge",
  ) {
    this.file = file;
    this.now = now;
    // Reading the card's last run and adding this one is one change.
    this.run = withRunsLock(file, () => {
      const previous = readRuns(file).findLast((run) => run.card === card);
      const run: CardRun = {
        card,
        id: randomUUID(),
        started: now().toISOString(),
        ended: null,
        steps: [],
        agentsNoted: true,
        kobble: currentRun(),
        ...(worker ? { worker } : {}),
        ...(kind ? { merge: true } : {}),
        ...(previous?.kept ? { kept: previous.kept } : {}),
        // A merge job after a build takes the card on; it tries nothing
        // again.
        ...(previous && (!kind || previous.merge)
          ? {
              retryOf: runId(previous),
              resumedBy: previous.responded?.kind ?? "automatic",
            }
          : {}),
      };
      appendRun(file, run);
      return run;
    });
  }

  // A line of what the step is doing.
  heard(line: string): void {
    this.line = line;
  }

  // Whether a step is on now.
  stepOpen(): boolean {
    return this.run.steps.at(-1)?.outcome === "now";
  }

  // What had to be stopped when the step that is on ended.
  stopped(found: Stopped): void {
    const step = this.run.steps.at(-1);
    if (!step) return;
    // A last line says how far a step got only for what that step ran.
    const last = found.programs.length > 0 ? runDiagnostic(this.line) : null;
    step.stopped = { ...found, last };
    this.save();
  }

  // A step starts.
  begin(step: string): void {
    this.line = null;
    this.run.steps.push({
      step,
      outcome: "now",
      at: this.now().toISOString(),
      note: null,
    });
    this.save();
  }

  // How the step that is on now ended.
  end(
    outcome: Exclude<StepOutcome, "now">,
    note: string | null,
    reason?: RunReason,
  ): void {
    const last = this.run.steps.at(-1);
    if (last?.outcome !== "now") return;
    last.outcome = outcome;
    last.ended = this.now().toISOString();
    last.note = runNote(note);
    if (reason) last.reason = reason;
    this.save();
  }

  // Runs `work`, kept as a part of the step that is on (run-parts.ts);
  // without one, only runs it.
  readonly during = async <T>(
    what: PartKind,
    name: string | undefined,
    work: () => Promise<T>,
  ): Promise<T> => {
    const step = this.run.steps.at(-1);
    if (step?.outcome !== "now") return await work();
    const save = () => {
      this.save();
    };
    return await keptPart({ step, save, now: this.now }, what, name, work);
  };

  keep(kept: Kept): void {
    this.run.kept = kept;
    this.save();
  }

  // Only the pull request is left to open, on this commit.
  leavePullRequest(left: PullRequestLeft): void {
    this.run.pullRequestLeft = left;
    this.save();
  }

  // The run is over; saying so again changes nothing, so every way out of
  // a job may close it.
  finish(): void {
    if (this.run.ended !== null) return;
    this.run.ended = this.now().toISOString();
    this.save();
  }

  private save(): void {
    appendRun(this.file, this.run);
  }
}

// Writes the run into the file: added, or merged over its earlier copy.
function appendRun(file: string, run: CardRun): void {
  withRunsLock(file, () => {
    const runs = readRuns(file);
    const i = runs.findIndex((one) => one.id === run.id);
    if (i < 0) runs.push(run);
    else runs[i] = { ...runs[i], ...run };
    const step = run.steps.at(-1);
    saveRuns(
      file,
      runs,
      new Date(run.ended ?? step?.ended ?? step?.at ?? run.started),
    );
  });
}

// The steps the card's last run passed when that run never ended (the
// factory closed or restarted on it): what the next job on the card need
// not do again (build-line.ts). None when its last run ended.
export function passedBeforeStop(runs: CardRun[], card: number): string[] {
  const last = lastRunThatGotOn(runs, card);
  if (!last || (last.ended !== null && !last.cutOff)) return [];
  return last.steps
    .filter((one) => one.outcome === "passed")
    .map((one) => one.step);
}

// The card's last run, past those that only waited before reaching the work
// (no room on the disk yet, GitHub silent): what the run before them left
// still holds.
export function lastRunThatGotOn(
  runs: CardRun[],
  card: number,
): CardRun | undefined {
  return runs.findLast((one) => {
    const step = one.steps.at(-1);
    const waited =
      step?.reason === "transient" && ["take", "sync"].includes(step.step);
    return one.card === card && !one.merge && !waited;
  });
}

// The step the card's last run ended on, stopped for the owner (a question,
// or a person's word needed), so the answer goes on at that step and not at
// the first agent step (walk.ts). None when the run was closed by the
// factory (passedBeforeStop), or ended any other way.
export function stoppedAtStep(runs: CardRun[], card: number): string | null {
  const last = lastRunThatGotOn(runs, card);
  if (!last || last.ended === null || last.cutOff) return null;
  const step = last.steps.at(-1);
  return step?.outcome === "stopped" ? step.step : null;
}

// What the card's last run left to do when it stopped at opening the pull
// request; none when its last run left nothing (build-line.ts).
export function pullRequestLeftBy(
  runs: CardRun[],
  card: number,
): PullRequestLeft | null {
  return lastRunThatGotOn(runs, card)?.pullRequestLeft ?? null;
}

// Each card's last run, and over the last `of` runs, how many failed or
// stopped at each step.
export function runsView(
  runs: CardRun[],
  of = 10,
): { last: Record<number, StepRun[]>; failures: Record<string, number> } {
  const last: Record<number, StepRun[]> = {};
  for (const run of runs) last[run.card] = run.steps;
  const failures: Record<string, number> = {};
  for (const run of runs.slice(-of)) {
    const failed = new Set(
      run.steps
        .filter((one) => one.outcome === "failed" || one.outcome === "stopped")
        .map((one) => one.step),
    );
    for (const step of failed) failures[step] = (failures[step] ?? 0) + 1;
  }
  return { last, failures };
}
