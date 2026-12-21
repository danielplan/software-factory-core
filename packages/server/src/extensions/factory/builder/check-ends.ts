// How the feature check's step ends (build-line.ts): it has nothing to prove
// when the branch changes nothing from main, and its "done" stands only when
// its Result proves every promise (not-proven.ts). A check that has no way to
// look (no device, the app will not open) never leaves the card stuck: the
// card goes to Review marked as not proven (limited-check.ts).

import type { CodeHost, PullRequests } from "../../../code-host.ts";
import type { BoardCard } from "./decide.ts";
import { changedFiles } from "./checks.ts";
import { noteUnchecked } from "./limited-check.ts";
import { proofProblemOf, provenOrStop } from "./not-proven.ts";
import { proofFormatPrompt } from "./prompts.ts";
import { stripMarker } from "./protocol.ts";
import type { Outcome } from "./walk.ts";

type CheckTools = {
  card: BoardCard;
  // A turn in the checker's conversation (build-line.ts).
  agent: (
    prompt: string,
    conversation: { id: string; resume: boolean },
    clashes: undefined,
    needs: { browser: boolean },
  ) => Promise<unknown>;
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

export async function uncheckedOr(
  tools: CheckTools & {
    codeHost: Pick<CodeHost, "originProblem">;
  },
  outcome: Outcome,
): Promise<Outcome> {
  if (outcome.kind !== "stop" || outcome.note !== "setup-failed")
    return outcome;
  const copy = (await tools.at.build()).path;
  // Not a missing way to look: the copy cannot be pushed from.
  if (await tools.codeHost.originProblem(copy)) return outcome;
  tools.onActivity("No way to check: to Review, marked not proven");
  noteUnchecked(copy, tools.card.number, stripMarker(outcome.text));
  return { kind: "pass" };
}

// A check that passed stands only when its Result proves every promise;
// otherwise the card stops. A Proof the factory cannot read (a formatting
// slip: the numbered items have no Verdict line it can find) goes back to
// the checker, in its own conversation, once, with what is wrong: it fixes
// the text and does not check again. Only then does an unreadable Proof, or
// a Result with really no Proof, stop the card.
export async function provenOr(
  tools: CheckTools,
  outcome: Outcome,
  conversation: { id: string },
): Promise<Outcome> {
  if (outcome.kind !== "pass") return outcome;
  const copy = (await tools.at.build()).path;
  const problem = proofProblemOf(copy, tools.card.number);
  if (problem?.kind === "unreadable") {
    tools.onActivity("The Proof could not be read: back to the checker once");
    await tools.agent(
      proofFormatPrompt(tools.card, problem.why),
      { id: conversation.id, resume: true },
      undefined,
      { browser: false },
    );
  }
  return provenOrStop(copy, tools.card.number) ?? outcome;
}
