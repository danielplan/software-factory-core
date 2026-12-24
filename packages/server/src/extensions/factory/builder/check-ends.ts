// How the feature check's step ends (build-line.ts): it has nothing to prove
// when the branch changes nothing from main, and its "done" stands only when
// its result proves every promise (not-proven.ts). A check that has no way to
// look (no device, the app will not open) never leaves the card stuck: the
// card goes to Review marked as not proven (uncheckedResult). Why the copy's
// products did not start is a comment of its own, as it was written.

import type { CodeHost, PullRequests } from "../../../code-host.ts";
import { commitTurn } from "./branches.ts";
import { writeCheck } from "./check-file.ts";
import { uncheckedResult } from "./check-result.ts";
import type { BoardCard } from "./decide.ts";
import { changedFiles } from "./checks.ts";
import type { Answer } from "./line-tools.ts";
import { provenOrStop } from "./not-proven.ts";
import { type Note, stripMarker } from "./protocol.ts";
import { type Outcome, outcomeOf } from "./walk.ts";

type CheckTools = {
  card: BoardCard;
  onActivity: (line: string) => void;
  at: { build: () => Promise<{ path: string }> };
  codeHost: Pick<PullRequests, "baseBranch"> & Pick<CodeHost, "originProblem">;
  say: (text: string, note: Note) => Promise<void>;
};

// The check's line in the card's tile and steps, never the programs' output.
const NOT_STARTED =
  "the copy's products did not start. What stopped them, and what they wrote, is in a comment on this card.";

// Whether the branch changes nothing from main.
export async function nothingToCheck(tools: CheckTools): Promise<boolean> {
  const base = await tools.codeHost.baseBranch();
  const copy = (await tools.at.build()).path;
  const nothing = (await changedFiles(copy, base)).length === 0;
  if (nothing) tools.onActivity("Nothing was built, so nothing to prove");
  return nothing;
}

// The check's answer as the step's outcome, its result kept on the branch.
// `notStarted`: why the copy's products did not start, so no check ran.
export async function checkOutcome(
  tools: CheckTools,
  answer: Answer,
  notStarted?: string,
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
  if (notStarted) await tools.say(notStarted, "not-started");
  const why = notStarted ? NOT_STARTED : stripMarker(answer.text);
  writeCheck(copy, card.number, uncheckedResult(why));
  await commitTurn(copy, card, onActivity);
  return { kind: "pass" };
}
