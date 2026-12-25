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

import type { Kept } from "./kept.ts";
import { runDiagnostic } from "./run-diagnostic.ts";
import { withRunsLock } from "./run-lock.ts";
import type { Outcome } from "./walk.ts";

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
};

// What a run that stopped at opening the pull request (GitHub did not
// answer) leaves for the next one: the commit the checks passed on, and the
// pull request's description, with what the builder did not prove. Only
// opening it is left to do.
export type PullRequestLeft = {
  head: string;
  description: string;
  notProven?: string[];
};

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
  // What the builder said it did not prove, until the check answers it.
  doubts?: string[];
  // A merge job's run (merge-run.ts): it says nothing about where the card's
  // build carries on.
  merge?: boolean;
};

export const RUN_HISTORY_DAYS = 30;
const HISTORY_AGE = RUN_HISTORY_DAYS * 24 * 60 * 60_000;
// Bound disk use on a busy installation. Recovery checkpoints are kept
// separately from the visible history cutoff.
const MAX_HISTORY = 5000;
const FILE = "build-runs.json";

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
    Boolean(run.pullRequestLeft) ||
    run.steps.at(-1)?.outcome === "stopped"
  );
}

function saveRuns(file: string, runs: CardRun[], now: Date): void {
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
        ...(worker ? { worker } : {}),
        ...(kind ? { merge: true } : {}),
        ...(previous?.kept ? { kept: previous.kept } : {}),
        ...(previous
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

  // A step starts.
  begin(step: string): void {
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
    last.note = runDiagnostic(note);
    if (reason) last.reason = reason;
    this.save();
  }

  keepDoubts(doubts: string[]): void {
    this.run.doubts = doubts;
    this.save();
  }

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
  const last = runs.filter((one) => one.card === card && !one.merge).at(-1);
  if (!last || last.ended !== null) return [];
  return last.steps
    .filter((one) => one.outcome === "passed")
    .map((one) => one.step);
}

// The card's last run, past those that only waited before reaching the work
// (no room on the disk yet, GitHub silent): what the run before them left
// still holds.
function lastRunThatGotOn(runs: CardRun[], card: number): CardRun | undefined {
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
  if (!last || last.ended === null) return null;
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

// What the card's last run that said any left unproven: a job that goes on
// later keeps them for the feature check to answer.
export function doubtsOf(runs: CardRun[], card: number): string[] {
  return runs.findLast((one) => one.card === card && one.doubts)?.doubts ?? [];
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

// How a step's outcome is kept in the card's run.
export function recordedOf(
  outcome: Outcome,
): [Exclude<StepOutcome, "now">, string | null, RunReason?] {
  if (outcome.kind === "pass" || outcome.kind === "end")
    return ["passed", null];
  if (outcome.kind === "fail")
    return ["failed", outcome.report, "check-failed"];
  if (outcome.kind === "stop") {
    const reason = outcome.reason ?? stopReason(outcome.note);
    const note =
      reason === "owner-decision"
        ? "Waiting for an owner decision."
        : outcome.text;
    return ["stopped", note, reason];
  }
  return ["stopped", "Left to the person working on it by hand."];
}

function stopReason(note: string): RunReason {
  if (note === "blocked" || note === "question") return "owner-decision";
  if (note === "setup-failed") return "environment";
  if (note === "out-of-sessions") return "exhausted";
  if (note === "checks-failed") return "check-failed";
  return "failed";
}
