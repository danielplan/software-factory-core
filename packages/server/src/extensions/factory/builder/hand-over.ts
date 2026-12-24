// The build line's last step: opens the card's pull request (or updates the
// one there is) with Implement's description and pictures and the check's
// proof, says it is ready and moves the card to Review; or merges it, when
// the team chose merge on green (not when the feature check could only look
// at part of the card: check-result.ts). A branch with no change from main has
// nothing to open: the builder found the card done already, says so, and
// the card goes to Done (a pull request with no commits is refused by the
// code host, and the card would be taken again and again). Each call to
// GitHub is tried again when it fails for a moment (code-host-calls.ts).

import type { Cards } from "../../../cards/cards.ts";
import { branchOf } from "../../../cards/cards.ts";
import type { CodeHost } from "../../../code-host.ts";
import { headOf } from "../../../push.ts";
import { changedFiles } from "./checks.ts";
import type { Shell } from "./checks.ts";
import { readCheck } from "./check-file.ts";
import type { CodeHostCall } from "../../../code-host-calls.ts";
import type { BoardCard } from "./decide.ts";
import { mergeOnGreen, type MergeTools } from "./merge-on-green.ts";
import { builtWords, uncheckedReason } from "./no-checks.ts";
import { notProvenFor, proofOf } from "./not-proven.ts";
import { lastReviewReady } from "./not-seen.ts";
import {
  answerMark,
  answerOfNote,
  learnedMark,
  notCheckedMark,
  notCheckedOf,
  notProvenMark,
  notProvenOf,
  type Proof,
  proofMark,
  proofOfNote,
  type Note,
  type ReviewAnswer,
} from "./protocol.ts";
import { realAiOf } from "./copy-servers.ts";
import { learnedIn } from "./learned.ts";
import { answerOf, decideAnswer, isCheckAgain } from "./review-answer.ts";
import type { Picture } from "./pictures.ts";
import {
  askedToCheckAgain,
  askedToMerge,
  openOrUpdate,
  type Round,
} from "./pull-requests.ts";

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

// What was built, of the whole card and of this round.
export type HandedOver = {
  description: string;
  doubts: string[];
  pictures: Picture[];
  round: Round;
};

// Whether the change was merged and then taken back out (merge on green).
export async function handOver(
  tools: HandOverTools,
  { description, doubts, pictures, round }: HandedOver,
  { call, open }: HandOverCalls,
): Promise<boolean> {
  const { card, cards, codeHost, at } = tools;
  const copy = (await at.build()).path;
  const base = await call(() => codeHost.baseBranch());
  const changed = await changedFiles(copy, base);
  if (changed.length === 0) {
    await nothingToChange(tools, description, call);
    return false;
  }
  // A card says "every check passes" only when checks ran.
  const none = uncheckedReason(copy, tools.available, changed);
  const url = await open(() =>
    openOrUpdate(
      codeHost,
      card,
      builtFor(card, { description, pictures, round }),
      at,
      none,
    ),
  );
  // The owner's own "merge" still merges; merge on green does not, when the
  // check could only look at part of the card, left a promise not proven or
  // listed something as not checked.
  const asked = askedToMerge(card);
  const branch = branchOf(card.number);
  // The proof pictures are linked in the commit that was pushed, so they
  // open after the branch is deleted.
  const pushed = await headOf(copy);
  const found = foundFor(copy, card, doubts, (file) =>
    codeHost.fileLink(pushed, file),
  );
  const { proof, notProven, notChecked } = found;
  const answer = decideAnswer(proof, found.answer, notProven.length, {
    realAi: realAiOf(copy, tools.available).map((one) => one.name),
    again: card.thread.some((m) => isCheckAgain(m.body)),
  });
  const limited = asked ? null : found.limited;
  if (
    limited === null &&
    (asked || notProven.length + notChecked.length === 0) &&
    (tools.mergeOnGreen?.() || asked)
  ) {
    const made = await call(() => codeHost.find(branch));
    if (made) return await merge(tools, copy, made, changed);
  }
  const said = { notProven, notChecked, learned: learnedIn(copy, card.number) };
  await call(() =>
    tools.say(
      reviewReadyNote(url, { limited, ...said, proof, answer, none }),
      "review-ready",
    ),
  );
  await call(() => cards.move(card.number, "review"));
  return false;
}

// A branch with no change from main: said, and the card is done.
async function nothingToChange(
  { card, cards, say }: HandOverTools,
  description: string,
  call: CodeHostCall,
): Promise<void> {
  await call(() =>
    say(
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
}

// What the pull request says of the build. Only checked again: nothing was
// built in this round, but the proof is its own.
function builtFor(
  card: BoardCard,
  { description, pictures, round }: Omit<HandedOver, "doubts">,
) {
  const checked = { text: "", pictures: [], since: undefined, proof: true };
  return {
    text: description,
    pictures,
    round: askedToCheckAgain(card) ? checked : round,
  };
}

// What the feature check found: its result kept with the card's runs. A card
// checked before results were kept has none: what its last review-ready note
// carries still holds.
function foundFor(
  copy: string,
  card: BoardCard,
  doubts: string[],
  link: (file: string) => string,
) {
  const check = readCheck(copy, card.number);
  const note = check ? "" : (lastReviewReady(card.thread)?.body ?? "");
  const kept = proofOfNote(note);
  if (kept)
    return {
      proof: kept,
      notProven: notProvenOf(note),
      notChecked: notCheckedOf(note),
      answer: answerOfNote(note),
      limited: null,
    };
  return {
    proof: proofOf(check, link),
    notProven: notProvenFor(check, doubts),
    notChecked: check?.not_checked ?? [],
    answer: answerOf(check),
    limited: check?.limited ?? null,
  };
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
// proven, what was not checked, the design rules learned and the proof list
// ride on it as hidden marks, so the card shows them; Merge asks first when
// something was not proven.
function reviewReadyNote(
  url: string,
  found: {
    limited: string | null;
    notProven: string[];
    notChecked: string[];
    learned: string[];
    proof: Proof | null;
    answer: ReviewAnswer | null;
    // Why no check ran, when none did (no-checks.ts).
    none: string | null;
  },
): string {
  const { limited, notProven, notChecked, learned, proof, answer } = found;
  const marks = [
    ...(notProven.length > 0 ? [notProvenMark(notProven)] : []),
    ...(notChecked.length > 0 ? [notCheckedMark(notChecked)] : []),
    ...(learned.length > 0 ? [learnedMark(learned)] : []),
    ...(proof ? [proofMark(proof)] : []),
    ...(answer ? [answerMark(answer)] : []),
  ].join("\n");
  return [
    headline(url, found),
    ...listed("Not proven", notProven),
    ...listed("Not checked", notChecked),
    ...listed("Learned", learned),
    limited,
    marks,
  ]
    .filter(Boolean)
    .join("\n\n");
}

// What the note says first: ready, or why it is not merged by itself.
function headline(
  url: string,
  {
    limited,
    notProven,
    notChecked,
    none,
  }: {
    limited: string | null;
    notProven: string[];
    notChecked: string[];
    none: string | null;
  },
): string {
  const why = [
    ...(limited === null
      ? []
      : ["the feature check could only look at part of it"]),
    ...(notProven.length === 0 ? [] : ["not everything was proven"]),
    ...(notChecked.length === 0 ? [] : ["not everything was checked"]),
  ];
  const { says, then, advice } = builtWords(none);
  if (why.length === 0)
    return `${says}: ${url} is ready for your review.${advice}`;
  const ask =
    limited === null && notProven.length === 0
      ? "look at what was not checked, and say on the card what is broken, or merge it"
      : "try what was not proven, and say on the card what is broken, or merge it anyway";
  return `${says}, ${then} ${why.join(" and ")}, so it is not merged by itself. ${url} waits for you in Review: ${ask}.${advice}`;
}

function listed(title: string, lines: string[]): string[] {
  if (lines.length === 0) return [];
  const bullets = lines.map((line) => `- ${line}`).join("\n");
  return [`**${title}**\n\n${bullets}`];
}
