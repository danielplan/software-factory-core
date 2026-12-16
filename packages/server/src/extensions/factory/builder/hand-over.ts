// The build line's last step: opens the card's pull request (or updates the
// one there is) with Implement's description and the screenshots the branch
// adds, says it is ready and moves the card to Review; or merges it, when
// the team chose merge on green (not when the feature check could only look
// at part of the card: limited-check.ts). A branch with no change from main has
// nothing to open: the builder found the card done already, says so, and
// the card goes to Done (a pull request with no commits is refused by the
// code host, and the card would be taken again and again). Each call to
// GitHub is tried again when it fails for a moment (code-host-calls.ts).

import type { Cards } from "../../../cards/cards.ts";
import { branchOf } from "../../../cards/cards.ts";
import type { CodeHost } from "../../../code-host.ts";
import { headOf } from "./branches.ts";
import { changedFiles } from "./checks.ts";
import type { Shell } from "./checks.ts";
import type { CodeHostCall } from "./code-host-calls.ts";
import type { BoardCard } from "./decide.ts";
import { limitedCheckOf } from "./limited-check.ts";
import { builtWords, uncheckedReason } from "./no-checks.ts";
import { mergeOnGreen, type MergeTools } from "./merge-on-green.ts";
import { notProvenFor, proofFor } from "./not-proven.ts";
import {
  answerMark,
  notProvenMark,
  type Proof,
  proofMark,
  type Note,
  type ReviewAnswer,
} from "./protocol.ts";
import { answerFor, decideAnswer } from "./review-answer.ts";
import { askedToMerge, openOrUpdate } from "./pull-requests.ts";

export type HandOverTools = {
  card: BoardCard;
  cards: Cards;
  codeHost: CodeHost;
  available: MergeTools["available"];
  at: { build: () => Promise<{ path: string }> };
  shell?: Shell;
  onActivity: (line: string) => void;
  say: (text: string, note: Note) => Promise<void>;
  mergeOnGreen?: () => boolean;
  signals?: NonNullable<MergeTools["signals"]>;
  now?: () => Date;
};

// The calls: one for each ask of GitHub, and one for opening the pull
// request as a whole (it asks a few times).
export type HandOverCalls = { call: CodeHostCall; open: CodeHostCall };

// Whether the change was merged and then taken back out (merge on green).
export async function handOver(
  tools: HandOverTools,
  description: string,
  { call, open }: HandOverCalls,
): Promise<boolean> {
  const { card, cards, codeHost, at } = tools;
  const copy = (await at.build()).path;
  const base = await call(() => codeHost.baseBranch());
  const changed = await changedFiles(copy, base);
  if (changed.length === 0) {
    await call(() =>
      tools.say(
        [
          "Nothing to change: the builder made no change for this card, so there is no pull request.",
          description.trim(),
        ]
          .filter(Boolean)
          .join("\n\n"),
        "nothing-to-change",
      ),
    );
    await call(() => cards.move(card.number, "done"));
    return false;
  }
  // A card says "every check passes" only when checks ran.
  const none = uncheckedReason(copy, tools.available, changed);
  const url = await open(() =>
    openOrUpdate(codeHost, card, description, at, none),
  );
  // The owner's own "merge" still merges; merge on green does not, when the
  // check could only look at part of the card, or left a promise not proven.
  const asked = askedToMerge(card);
  const branch = branchOf(card.number);
  // The proof pictures are linked in the commit that was pushed, so they
  // open after the branch is deleted.
  const pushed = await headOf(copy);
  const proof = proofFor(copy, card.number, (file) =>
    codeHost.fileLink(pushed, file),
  );
  const notProven = notProvenFor(copy, card.number, description, proof);
  const answer = decideAnswer(
    proof,
    answerFor(copy, card.number),
    notProven.length,
  );
  const limited = asked ? null : limitedCheckOf(copy, card.number);
  if (
    limited === null &&
    (asked || notProven.length === 0) &&
    (tools.mergeOnGreen?.() || asked)
  ) {
    const made = await call(() => codeHost.find(branch));
    if (made) return await merge(tools, copy, made, changed);
  }
  await call(() =>
    tools.say(
      reviewReadyNote(url, { limited, notProven, proof, answer, none }),
      "review-ready",
    ),
  );
  await call(() => cards.move(card.number, "review"));
  return false;
}

async function merge(
  tools: HandOverTools,
  copy: string,
  made: { number: number; url: string },
  changed: string[],
): Promise<boolean> {
  const { card, codeHost } = tools;
  const merged = await mergeOnGreen(
    {
      card,
      cards: tools.cards,
      codeHost,
      available: tools.available,
      copy,
      changed,
      ...(tools.shell ? { shell: tools.shell } : {}),
      onActivity: tools.onActivity,
      say: tools.say,
      ...(tools.signals ? { signals: tools.signals } : {}),
      ...(tools.now ? { now: tools.now } : {}),
    },
    made,
  );
  return merged === "reverted";
}

// The note that says the pull request waits in Review: what was not
// proven and the proof list ride on it as hidden marks, so the card shows
// them and Merge asks first.
function reviewReadyNote(
  url: string,
  found: {
    limited: string | null;
    notProven: string[];
    proof: Proof | null;
    answer: ReviewAnswer | null;
    // Why no check ran, when none did (no-checks.ts).
    none: string | null;
  },
): string {
  const { limited, notProven, proof, answer, none } = found;
  const marks = [
    ...(notProven.length > 0 ? [notProvenMark(notProven)] : []),
    ...(proof ? [proofMark(proof)] : []),
    ...(answer ? [answerMark(answer)] : []),
  ].join("\n");
  const parts: string[] = [];
  const { says, then, advice } = builtWords(none);
  if (limited === null && notProven.length === 0) {
    parts.push(`${says}: ${url} is ready for your review.${advice}`);
  } else {
    const why = [
      ...(limited === null
        ? []
        : ["the feature check could only look at part of it"]),
      ...(notProven.length === 0 ? [] : ["not everything was proven"]),
    ].join(" and ");
    const ask =
      "try what was not proven, and say on the card what is broken, or merge it anyway";
    parts.push(
      `${says}, ${then} ${why}, so it is not merged by itself. ${url} waits for you in Review: ${ask}.${advice}`,
    );
  }
  if (notProven.length > 0)
    parts.push(`**Not proven**\n\n${bulletsOf(notProven)}`);
  if (limited !== null) parts.push(limited);
  return [...parts, marks].filter(Boolean).join("\n\n");
}

const bulletsOf = (lines: string[]) =>
  lines.map((line) => `- ${line}`).join("\n");
