// The proof list of a card in Review, read for the page: how many promises
// there are, which of them were not proven (by their number in the list) and
// whether all were. Kept apart from the component so it is checked on its own.

import type { CardPanel } from "../../api/schemas/factory.ts";

export type ProofSummary = {
  count: number;
  // The 1-based numbers of the promises not proven.
  notProven: number[];
};

export function proofSummary(proof: CardPanel["proof"]): ProofSummary | null {
  if (!proof || proof.promises.length === 0) return null;
  return {
    count: proof.promises.length,
    notProven: proof.promises.flatMap((one, at) =>
      one.verdict === "proven" ? [] : [at + 1],
    ),
  };
}
