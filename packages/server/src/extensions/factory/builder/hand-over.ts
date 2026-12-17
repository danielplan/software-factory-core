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
import { mergeOnGreen, type MergeTools } from "./merge-on-green.ts";
import { notCheckedFor, notProvenFor, proofFor } from "./not-proven.ts";
import {
  answerMark,
  notCheckedMark,
  notProvenMark,
  type Proof,
  proofMark,
  type Note,
  type ReviewAnswer,
} from "./protocol.ts";
import { realAiOf } from "./copy-servers.ts";
import { answerFor, decideAnswer, isCheckAgain } from "./review-answer.ts";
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
  if ((await changedFiles(copy, base)).length === 0) {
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
  const url = await open(() => openOrUpdate(codeHost, card, description, at));
  // The owner's own "merge" still merges; merge on green does not, when the
  // check could only look at part of the card, left a promise not proven or
  // listed something as not checked.
  const asked = askedToMerge(card);
  const branch = branchOf(card.number);
  // The proof pictures are linked in the commit that was pushed, so they
  // open after the branch is deleted.
  const pushed = await headOf(copy);
  const proof = proofFor(copy, card.number, (file) =>
    codeHost.fileLink(pushed, file),
  );
  const notProven = notProvenFor(copy, card.number, description, proof);
  const notChecked = notCheckedFor(copy, card.number, proof);
  const answer = decideAnswer(
    proof,
    answerFor(copy, card.number),
    notProven.length,
    {
      realAi: realAiOf(copy, tools.available).map((one) => one.name),
      again: card.thread.some((m) => isCheckAgain(m.body)),
    },
  );
  const limited = asked ? null : limitedCheckOf(copy, card.number);
  if (
    limited === null &&
    (asked || notProven.length + notChecked.length === 0) &&
    (tools.mergeOnGreen?.() || asked)
  ) {
    const made = await call(() => codeHost.find(branch));
    if (made) return await merge(tools, copy, made);
  }
  await call(() =>
    tools.say(
      reviewReadyNote(url, limited, { notProven, notChecked }, proof, answer),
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
): Promise<boolean> {
  const { card, codeHost } = tools;
  const merged = await mergeOnGreen(
    {
      card,
      cards: tools.cards,
      codeHost,
      available: tools.available,
      copy,
      changed: await changedFiles(copy, await codeHost.baseBranch()),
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
// proven, what was not checked and the proof list ride on it as hidden
// marks, so the card shows them; Merge asks first when something was not
// proven.
function reviewReadyNote(
  url: string,
  limited: string | null,
  { notProven, notChecked }: { notProven: string[]; notChecked: string[] },
  proof: Proof | null,
  answer: ReviewAnswer | null,
): string {
  const marks = [
    ...(notProven.length > 0 ? [notProvenMark(notProven)] : []),
    ...(notChecked.length > 0 ? [notCheckedMark(notChecked)] : []),
    ...(proof ? [proofMark(proof)] : []),
    ...(answer ? [answerMark(answer)] : []),
  ].join("\n");
  return [
    headline(url, limited, notProven, notChecked),
    ...listed("Not proven", notProven),
    ...listed("Not checked", notChecked),
    limited,
    marks,
  ]
    .filter(Boolean)
    .join("\n\n");
}

// What the note says first: ready, or why it is not merged by itself.
function headline(
  url: string,
  limited: string | null,
  notProven: string[],
  notChecked: string[],
): string {
  const why = [
    ...(limited === null
      ? []
      : ["the feature check could only look at part of it"]),
    ...(notProven.length === 0 ? [] : ["not everything was proven"]),
    ...(notChecked.length === 0 ? [] : ["not everything was checked"]),
  ];
  if (why.length === 0)
    return `Built, and every check passes: ${url} is ready for your review.`;
  const ask =
    limited === null && notProven.length === 0
      ? "look at what was not checked, and say on the card what is broken, or merge it"
      : "try what was not proven, and say on the card what is broken, or merge it anyway";
  return `Built, and every check passes, but ${why.join(" and ")}, so it is not merged by itself. ${url} waits for you in Review: ${ask}.`;
}

function listed(title: string, lines: string[]): string[] {
  if (lines.length === 0) return [];
  const bullets = lines.map((line) => `- ${line}`).join("\n");
  return [`**${title}**\n\n${bullets}`];
}
