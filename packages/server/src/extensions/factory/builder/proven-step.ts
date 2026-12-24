// The build line's "Everything proven?" step: the card goes on to Merge
// only when the feature check proved every promise, looked at all of it,
// listed nothing as not checked and the team chose Merge by itself; the
// owner's own Merge counts as that yes. Else the card ends in Review with
// what is open and why. Read from the check's kept result, nowhere else
// (hand-over.ts).

import { branchOf } from "../../../cards/cards.ts";
import { headOf } from "../../../push.ts";
import { changedFiles } from "./checks.ts";
import { realAiOf } from "./copy-servers.ts";
import {
  type Found,
  foundFor,
  type HandOverCalls,
  type HandOverTools,
  openSections,
  listed,
} from "./hand-over.ts";
import { learnedIn } from "./learned.ts";
import { builtWords, uncheckedReason } from "./no-checks.ts";
import {
  answerMark,
  learnedMark,
  notCheckedMark,
  notProvenMark,
  proofMark,
  type ReviewAnswer,
} from "./protocol.ts";
import { askedToMerge } from "./pull-requests.ts";
import { decideAnswer, isCheckAgain } from "./review-answer.ts";
import type { Outcome } from "./walk.ts";

export type ProvenTools = HandOverTools & {
  // Whether the team chose Merge by itself, read when the question is asked.
  mergeOnGreen?: () => boolean;
};

// Whether there is a check result, every entry of it is proven, and it is
// not limited, waived or with something not checked.
export function everythingProven(found: Found): boolean {
  return (
    found.proof !== null &&
    found.proof.promises.every((one) => one.verdict === "proven") &&
    found.limited === null &&
    !found.waived &&
    found.notProven.length === 0 &&
    found.notChecked.length === 0
  );
}

export async function askIfProven(
  tools: ProvenTools,
  doubts: string[],
  calls: HandOverCalls,
): Promise<Outcome> {
  if (askedToMerge(tools.card)) return { kind: "pass" };
  const copy = (await tools.at.build()).path;
  const found = foundFor(copy, tools.card, doubts);
  if (tools.mergeOnGreen?.() && everythingProven(found))
    return { kind: "pass" };
  await toReview(tools, doubts, calls);
  return { kind: "end", to: "review" };
}

// The card ends in Review: its note says what is open, or why it waits.
// What was not proven, what was not checked, the design rules learned and
// the proof list ride on the note as hidden marks, so the card shows them;
// Merge asks first when something was not proven. `why`: why a card that
// was to be merged was not.
export async function toReview(
  tools: ProvenTools,
  doubts: string[],
  { call }: HandOverCalls,
  why: string | null = null,
): Promise<void> {
  const { card, cards, codeHost, at } = tools;
  const copy = (await at.build()).path;
  const commit = await headOf(copy);
  // The proof pictures are linked in the commit that was pushed, so they
  // open after the branch is deleted.
  const found = foundFor(copy, card, doubts, (file) =>
    codeHost.fileLink(commit, file),
  );
  const made = await call(() => codeHost.find(branchOf(card.number)));
  const base = await call(() => codeHost.baseBranch());
  const changed = await changedFiles(copy, base);
  await call(() =>
    tools.say(
      reviewNote(made?.url ?? "The pull request", found, {
        why,
        none: uncheckedReason(copy, tools.available, changed),
        off: !tools.mergeOnGreen?.(),
        learned: learnedIn(copy, card.number),
        answer: decideAnswer(
          found.proof,
          found.answer,
          found.notProven.length,
          {
            realAi: realAiOf(copy, tools.available).map((one) => one.name),
            again: card.thread.some((m) => isCheckAgain(m.body)),
          },
        ),
      }),
      "review-ready",
    ),
  );
  await call(() => cards.move(card.number, "review"));
}

function reviewNote(
  url: string,
  found: Found,
  {
    why,
    none,
    off,
    learned,
    answer,
  }: {
    why: string | null;
    // Why no check ran, when none did (no-checks.ts).
    none: string | null;
    off: boolean;
    learned: string[];
    answer: ReviewAnswer | null;
  },
): string {
  const marks = [
    ...(found.notProven.length > 0 ? [notProvenMark(found.notProven)] : []),
    ...(found.notChecked.length > 0 ? [notCheckedMark(found.notChecked)] : []),
    ...(learned.length > 0 ? [learnedMark(learned)] : []),
    ...(found.proof ? [proofMark(found.proof)] : []),
    ...(answer ? [answerMark(answer)] : []),
  ].join("\n");
  return [
    headline(url, found, { why, none, off }),
    ...openSections(found),
    ...listed("Learned", learned),
    marks,
  ]
    .filter(Boolean)
    .join("\n\n");
}

// What is open about the card, in words; none when it is all proven.
function reasons(found: Found): string[] {
  return [
    ...(found.limited === null
      ? []
      : ["the feature check could only look at part of it"]),
    ...(found.proof === null && found.limited === null && !found.waived
      ? ["no feature check proved it"]
      : []),
    ...(found.notProven.length === 0 ? [] : ["not everything was proven"]),
    ...(found.notChecked.length === 0 ? [] : ["not everything was checked"]),
  ];
}

// What the note says first: ready, or why it is not merged by itself.
function headline(
  url: string,
  found: Found,
  { why, none, off }: { why: string | null; none: string | null; off: boolean },
): string {
  const { says, then, advice } = builtWords(none);
  const ready = `${says}: ${url} is ready for your review.`;
  if (why !== null) return `${ready} ${why}, so it waits for you.${advice}`;
  const open = reasons(found);
  if (open.length === 0)
    return off
      ? `${ready} Merge by itself is off, so it waits for you.${advice}`
      : `${ready}${advice}`;
  const ask =
    found.limited === null && found.notProven.length === 0
      ? "look at what was not checked, and say on the card what is broken, or merge it"
      : "try what was not proven, and say on the card what is broken, or merge it anyway";
  return `${says}, ${then} ${open.join(" and ")}, so it is not merged by itself. ${url} waits for you in Review: ${ask}.${advice}`;
}
