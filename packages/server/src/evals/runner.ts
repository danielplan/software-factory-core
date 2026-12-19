import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

type Provider = "claude" | "codex";
type Outcome = { passed: boolean; observed: string[] };
type Unavailable = { unavailable: string };

export type EvalCase = {
  id: string;
  expected: string;
  run(context: {
    directory: string;
    trial: number;
  }): Promise<Outcome | Unavailable>;
};

type Options = {
  cases: readonly EvalCase[];
  provider: Provider;
  model?: string;
  trials: number;
  scratch?: string;
};

type Result = {
  case: string;
  trial: number;
  status: "pass" | "fail" | "unavailable";
  provider: Provider;
  model: string;
  durationMs: number;
  expected: string;
  observed: string[];
};

export const MAX_TRIALS = 3;

export async function runAgentEvals(options: Options): Promise<Result[]> {
  if (
    !Number.isInteger(options.trials) ||
    options.trials < 1 ||
    options.trials > MAX_TRIALS
  )
    throw new Error(`Trial count must be between 1 and ${String(MAX_TRIALS)}.`);
  const results: Result[] = [];
  for (const one of options.cases)
    for (let trial = 1; trial <= options.trials; trial++)
      results.push(await runTrial(one, trial, options));
  return results;
}

async function runTrial(
  one: EvalCase,
  trial: number,
  options: Options,
): Promise<Result> {
  const start = performance.now();
  const outcome = await inFixture(one, trial, options.scratch ?? tmpdir());
  return {
    case: one.id,
    trial,
    provider: options.provider,
    model: options.model ?? "provider default",
    durationMs: Math.round(performance.now() - start),
    expected: one.expected,
    ...summarize(outcome),
  };
}

function summarize(
  outcome: Outcome | Unavailable,
): Pick<Result, "status" | "observed"> {
  if ("unavailable" in outcome)
    return { status: "unavailable", observed: [outcome.unavailable] };
  return {
    status: outcome.passed ? "pass" : "fail",
    observed: outcome.observed,
  };
}

async function inFixture(
  one: EvalCase,
  trial: number,
  scratch: string,
): Promise<Outcome | Unavailable> {
  try {
    const directory = await mkdtemp(join(scratch, "kobble-eval-"));
    try {
      return await one.run({ directory, trial });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  } catch {
    // Exceptions may contain provider output or sensitive machine paths.
    return { unavailable: "Trial could not run" };
  }
}
