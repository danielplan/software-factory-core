// How the feature check's step ends (build-line.ts): it has nothing to prove
// when the branch changes nothing from main, and its "done" stands only when
// its result proves every promise (not-proven.ts). A check that has no way to
// look (no device, the app will not open) never leaves the card stuck: the
// card goes to Review marked as not proven (uncheckedResult).

import type { CodeHost, PullRequests } from "../../../code-host.ts";
import { commitTurn } from "./branches.ts";
import { writeCheck } from "./check-file.ts";
import { uncheckedResult } from "./check-result.ts";
import type { BoardCard } from "./decide.ts";
import { changedFiles } from "./checks.ts";
import type { Answer } from "./line-tools.ts";
import { provenOrStop } from "./not-proven.ts";
import { stripMarker } from "./protocol.ts";
import { type Outcome, outcomeOf } from "./walk.ts";

type CheckTools = {
  card: BoardCard;
  onActivity: (line: string) => void;
  at: { build: () => Promise<{ path: string }> };
  codeHost: Pick<PullRequests, "baseBranch"> & Pick<CodeHost, "originProblem">;
};

// Whether the branch changes nothing from main.
export async function nothingToCheck(tools: CheckTools): Promise<boolean> {
  const base = await tools.codeHost.baseBranch();
  const copy = (await tools.at.build()).path;
  const nothing = (await changedFiles(copy, base)).length === 0;
  if (nothing) tools.onActivity("Nothing was built, so nothing to prove");
  return nothing;
}

// The check's answer as the step's outcome, its result kept on the branch.
export async function checkOutcome(
  tools: CheckTools,
  answer: Answer,
): Promise<Outcome> {
  const { card, onActivity } = tools;
  const outcome = outcomeOf(answer, "proof-tooling");
  const setup = outcome.kind === "stop" && outcome.note === "setup-failed";
  if (!answer.check && !setup) return outcome;
  const copy = (await tools.at.build()).path;
  if (answer.check) {
    writeCheck(copy, card.number, answer.check, answer.text);
    await commitTurn(copy, card, onActivity);
    return provenOrStop(answer.check) ?? outcome;
  }
  // Not a missing way to look: the copy cannot be pushed from.
  if (await tools.codeHost.originProblem(copy)) return outcome;
  onActivity("No way to check: to Review, marked not proven");
  writeCheck(copy, card.number, uncheckedResult(stripMarker(answer.text)));
  await commitTurn(copy, card, onActivity);
  return { kind: "pass" };
}
