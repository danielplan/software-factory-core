// Where a card's merge or Resolve is, as the board says it (merge-queue.ts).

export type MergePhase =
  "waiting" | "main" | "settling" | "tests" | "fixing" | "merging";

export type Merging = {
  phase: MergePhase;
  // The files being settled.
  files?: number;
  // The card it waits for.
  after?: number;
  // Resolve: nothing is merged.
  resolve: boolean;
};
