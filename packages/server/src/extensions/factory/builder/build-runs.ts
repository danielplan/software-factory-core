// What the builder did on each card's build line, step by step: the run
// records behind a card's path ("How it builds" with the card) and the
// failures over the last runs. Kept on this computer, next to the builder's
// working copies (build-runs.json), the newest KEPT runs; a run is the walk
// of one job (walk.ts).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import type { Outcome } from "./walk.ts";

export type StepOutcome = "now" | "passed" | "failed" | "stopped";

export type StepRun = {
  step: string;
  outcome: StepOutcome;
  // When it started, and when it ended (none while it runs).
  at: string;
  ended?: string;
  // What it found (a failure's report, why it stopped), short.
  note: string | null;
};

// What a run that stopped at opening the pull request (GitHub did not
// answer) leaves for the next one: the commit the checks passed on, and the
// pull request's description. Only opening it is left to do.
export type PullRequestLeft = { head: string; description: string };

export type CardRun = {
  card: number;
  started: string;
  ended: string | null;
  steps: StepRun[];
  pullRequestLeft?: PullRequestLeft;
};

const KEPT = 30;
const NOTE = 400;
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

const short = (text: string | null) =>
  text === null ? null : text.trim().slice(0, NOTE) || null;

// One job's run, written as it goes.
export class BuildRun {
  private readonly file: string;
  private readonly run: CardRun;
  private readonly now: () => Date;

  constructor(file: string, card: number, now: () => Date = () => new Date()) {
    this.file = file;
    this.now = now;
    this.run = {
      card,
      started: now().toISOString(),
      ended: null,
      steps: [],
    };
    this.save();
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
  end(outcome: Exclude<StepOutcome, "now">, note: string | null): void {
    const last = this.run.steps.at(-1);
    if (last?.outcome !== "now") return;
    last.outcome = outcome;
    last.ended = this.now().toISOString();
    last.note = short(note);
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
    const others = readRuns(this.file).filter(
      (one) => one.card !== this.run.card || one.started !== this.run.started,
    );
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(
      this.file,
      `${JSON.stringify({ runs: [...others, this.run].slice(-KEPT) }, null, 2)}\n`,
    );
  }
}

// The steps the card's last run passed when that run never ended (the
// factory closed or restarted on it): what the next job on the card need
// not do again (build-line.ts). None when its last run ended.
export function passedBeforeStop(runs: CardRun[], card: number): string[] {
  const last = runs.filter((one) => one.card === card).at(-1);
  if (!last || last.ended !== null) return [];
  return last.steps
    .filter((one) => one.outcome === "passed")
    .map((one) => one.step);
}

// The step the card's last run ended on, stopped for the owner (a question,
// or a person's word needed), so the answer goes on at that step and not at
// the first agent step (walk.ts). None when the run was closed by the
// factory (passedBeforeStop), or ended any other way.
export function stoppedAtStep(runs: CardRun[], card: number): string | null {
  const last = runs.filter((one) => one.card === card).at(-1);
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
  return (
    runs.filter((one) => one.card === card).at(-1)?.pullRequestLeft ?? null
  );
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
): ["passed" | "failed" | "stopped", string | null] {
  if (outcome.kind === "pass") return ["passed", null];
  if (outcome.kind === "fail") return ["failed", outcome.report];
  if (outcome.kind === "stop") return ["stopped", outcome.text];
  return [
    "stopped",
    outcome.why ?? "Left to the person working on it by hand.",
  ];
}
