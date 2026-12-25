// The line of a merge job (merge-run.ts), made of the card's own steps: sync
// with main, all tests and merge, with the fixers of those (settle the clash,
// one round of fixing red tests). Nothing builds or tries the feature again:
// the owner's Merge is the yes. Resolve is the same line without Merge.

import { catchUpFlow, type FlowLine } from "@software-factory/core";

// The steps a merge job has no use for: the card is taken and handed over
// already.
const NOT_WALKED = new Set(["take", "pull-request", "proven"]);

export function mergeLine(flow: FlowLine, merge: boolean): FlowLine {
  const caughtUp = catchUpFlow(flow);
  return {
    line: caughtUp.line.filter(
      (step) => !NOT_WALKED.has(step.id) && (merge || step.id !== "merge"),
    ),
    fixers: caughtUp.fixers.map((fixer) =>
      fixer.id === "fix-checks" && fixer.fixes
        ? { ...fixer, fixes: { ...fixer.fixes, rounds: 1 } }
        : fixer,
    ),
  };
}
