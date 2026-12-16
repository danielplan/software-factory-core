// How the feature check's step ends (build-line.ts): it has nothing to prove
// when the branch changes nothing from main, and its "done" stands only when
// its Result proves every promise (not-proven.ts).

import type { PullRequests } from "../../../code-host.ts";
import type { BoardCard } from "./decide.ts";
import { changedFiles } from "./checks.ts";
import { provenOrStop } from "./not-proven.ts";
import type { Outcome } from "./walk.ts";

type CheckTools = {
  card: Pick<BoardCard, "number">;
  onActivity: (line: string) => void;
  at: { build: () => Promise<{ path: string }> };
  codeHost: Pick<PullRequests, "baseBranch">;
};

// Whether the branch changes nothing from main.
export async function nothingToCheck(tools: CheckTools): Promise<boolean> {
  const base = await tools.codeHost.baseBranch();
  const copy = (await tools.at.build()).path;
  const nothing = (await changedFiles(copy, base)).length === 0;
  if (nothing) tools.onActivity("Nothing was built, so nothing to prove");
  return nothing;
}

// A check that passed stands only when its Result proves every promise;
// otherwise the card stops.
export async function provenOr(
  tools: CheckTools,
  outcome: Outcome,
): Promise<Outcome> {
  if (outcome.kind !== "pass") return outcome;
  const copy = (await tools.at.build()).path;
  return provenOrStop(copy, tools.card.number) ?? outcome;
}
