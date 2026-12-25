// Where a job goes on with a card an earlier one worked on (jobs.ts).

import type { FlowLine } from "@software-factory/core";

import type { earlierRun } from "./only-pull-request.ts";

// Where the walk goes on: the agent's steps before it did their work already.
export function resumedAt(
  flow: FlowLine,
  earlier: Awaited<ReturnType<typeof earlierRun>>,
): string | null {
  if (earlier.stoppedAt !== null) return earlier.stoppedAt;
  if (!earlier.builtBefore) return null;
  const built = flow.line.findIndex((one) => one.id === "implement");
  return flow.line[built + 1]?.id ?? null;
}
