// Where a job goes on with a card an earlier one worked on (jobs.ts).

import type { FlowLine } from "@software-factory/core";

import type { BoardCard } from "./decide.ts";
import type { Kept } from "./kept.ts";
import type { earlierRun } from "./only-pull-request.ts";
import { askedToCheckAgain } from "./pull-requests.ts";

// Asked to check again: it is tried afresh.
export function keptFor(card: BoardCard, kept: Kept): Kept {
  return askedToCheckAgain(card) ? { ...kept, tried: undefined } : kept;
}

// Where the walk goes on: the agent's steps before it did their work already.
export function resumedAt(
  flow: FlowLine,
  card: BoardCard,
  earlier: Awaited<ReturnType<typeof earlierRun>>,
): string | null {
  // Asked to check again: the feature check, and nothing before it.
  if (askedToCheckAgain(card)) return "check-feature";
  if (earlier.stoppedAt !== null) return earlier.stoppedAt;
  if (!earlier.builtBefore) return null;
  const built = flow.line.findIndex((one) => one.id === "implement");
  return flow.line[built + 1]?.id ?? null;
}
