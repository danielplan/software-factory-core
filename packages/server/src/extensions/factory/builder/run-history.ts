import {
  type CardRun,
  recentRuns,
  RUN_HISTORY_DAYS,
  RUN_REASONS,
  runId,
  type RunReason,
  type StepRun,
} from "./build-runs.ts";
import { runNote } from "./run-diagnostic.ts";

type HistoryStep = Omit<StepRun, "reason"> & { reason: RunReason | null };
type HistoryRun = {
  card: number;
  id: string;
  started: string;
  ended: string | null;
  cutOff: CardRun["cutOff"] | null;
  worker: string | null;
  // A merge job's run, not a try at building the card.
  merge: boolean;
  agentsNoted: boolean;
  retryOf: string | null;
  resumedBy: CardRun["resumedBy"] | null;
  responded: CardRun["responded"] | null;
  // Which try of the card this is (1 for the first), and, for a retry, why
  // the run before it waited or stopped and what let this one go on.
  attempt: number;
  waitedFor: RunReason | null;
  proceededBy: Proceeded | null;
  steps: HistoryStep[];
  recovered: string[];
};

export type Proceeded =
  | "owner-answer"
  | "retry-requested"
  | "pause-ended"
  | "capability-recovered"
  | "automatic-retry";

export function buildHistory(
  runs: CardRun[],
  filters: URLSearchParams,
  now = new Date(),
  project: string | null = null,
) {
  const today = recentRuns(runs, now);
  const byId = new Map(runs.map((run) => [runId(run), run]));
  const retried = new Set(
    today.flatMap((run) => (run.retryOf ? [run.retryOf] : [])),
  );
  const matches = today
    .filter((run) => matchesRun(run, filters))
    .map((run) => historyRun(run, byId, retried.has(runId(run)), filters))
    .filter((run) => run.steps.length > 0)
    .reverse();
  const limit = intIn(filters.get("limit"), 50, 100);
  const offset = intIn(filters.get("offset"), 0, 5000);
  return {
    project,
    days: RUN_HISTORY_DAYS,
    count: matches.length,
    offset,
    reasons: summarize(matches),
    runs: matches.slice(offset, offset + limit),
  };
}

function intIn(
  value: string | null,
  fallback: number,
  maximum: number,
): number {
  const number = value === null ? fallback : Number(value);
  return Number.isInteger(number) && number >= 0
    ? Math.min(number, maximum)
    : fallback;
}

function matchesRun(run: CardRun, filters: URLSearchParams): boolean {
  const card = filters.get("card");
  const since = filters.get("since");
  const until = filters.get("until");
  const started = Date.parse(run.started);
  return (
    (!card || Number(card) === run.card) &&
    (!since || Date.parse(since) <= started) &&
    (!until || started < Date.parse(until))
  );
}

function reasonOf(step: StepRun, interrupted: boolean): RunReason | null {
  if (step.reason) return step.reason;
  if (step.outcome === "now" && interrupted) return "interrupted";
  if (step.outcome === "stopped" || step.outcome === "failed") return "unknown";
  return null;
}

function attemptOf(run: CardRun, byId: ReadonlyMap<string, CardRun>): number {
  let attempt = 1;
  const seen = new Set([runId(run)]);
  for (let at = run; at.retryOf;) {
    const before = byId.get(at.retryOf);
    if (!before || seen.has(runId(before))) break;
    seen.add(runId(before));
    attempt++;
    at = before;
  }
  return attempt;
}

// Why a run that was tried again stopped or waited: its last step's reason.
// A step still "on" in such a run was interrupted.
function lastReason(run: CardRun): RunReason | null {
  const step = run.steps.at(-1);
  return step ? reasonOf(step, true) : null;
}

// What let a retry go on, said from what the run before it stopped for:
// the owner's word, a request, a pause that ended, a tool that works again,
// or a plain automatic try.
function proceededBy(run: CardRun, previous: CardRun): Proceeded {
  if (run.resumedBy === "owner-answer") return "owner-answer";
  if (run.resumedBy === "retry-requested") return "retry-requested";
  const why = lastReason(previous);
  if (why === "transient" || why === "owner-paused") return "pause-ended";
  const stoppedAgain = run.steps.some(
    (step) => step.outcome === "failed" || step.outcome === "stopped",
  );
  if ((why === "environment" || why === "proof-tooling") && !stoppedAgain)
    return "capability-recovered";
  return "automatic-retry";
}

function historyRun(
  run: CardRun,
  byId: ReadonlyMap<string, CardRun>,
  interrupted: boolean,
  filters: URLSearchParams,
): HistoryRun {
  const previous = run.retryOf ? byId.get(run.retryOf) : undefined;
  const step = filters.get("step");
  const reason = filters.get("reason");
  const earlier = new Set(
    previous?.steps
      .filter((entry) => entry.outcome !== "passed")
      .map((entry) => entry.step),
  );
  const recovered = run.steps.flatMap((entry) => {
    if (entry.outcome !== "passed") {
      if (entry.outcome !== "now") earlier.add(entry.step);
      return [];
    }
    return earlier.delete(entry.step) ? [entry.step] : [];
  });
  return {
    id: runId(run),
    card: run.card,
    started: run.started,
    ended: run.ended,
    cutOff: run.cutOff ?? null,
    worker: run.worker ?? null,
    merge: run.merge === true,
    agentsNoted: run.agentsNoted === true,
    retryOf: run.retryOf ?? null,
    resumedBy: run.resumedBy ?? null,
    responded: run.responded ?? null,
    attempt: attemptOf(run, byId),
    waitedFor: previous ? lastReason(previous) : null,
    proceededBy: previous ? proceededBy(run, previous) : null,
    steps: run.steps
      .map((entry) => ({
        ...entry,
        note: runNote(entry.note),
        reason: reasonOf(entry, interrupted),
      }))
      .filter(
        (entry) =>
          (!step || entry.step === step) &&
          (!reason || entry.reason === reason),
      ),
    recovered: [...new Set(recovered)],
  };
}

function summarize(runs: HistoryRun[]) {
  const counts = new Map<RunReason, { runs: number; cards: Set<number> }>();
  for (const run of runs) {
    for (const reason of new Set(
      run.steps.flatMap((step) => (step.reason ? [step.reason] : [])),
    )) {
      const row = counts.get(reason) ?? { runs: 0, cards: new Set<number>() };
      row.runs++;
      row.cards.add(run.card);
      counts.set(reason, row);
    }
  }
  return RUN_REASONS.flatMap((reason) => {
    const row = counts.get(reason);
    return row ? [{ reason, runs: row.runs, cards: row.cards.size }] : [];
  });
}
