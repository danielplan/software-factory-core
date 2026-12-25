// The build line's "Open the pull request" step: opens the card's pull
// request (or updates the one there is) with Implement's description, what
// is still open, its pictures and the check's proof (description.ts). A branch with no change
// from main has nothing to open: the builder found the card done already,
// says so, and the card goes to Done (a pull request with no commits is
// refused by the code host, and the card would be taken again and again).
// What the feature check found is read here for this step and for the two
// that follow (proven-step.ts, merge-step.ts). Each call to GitHub is tried
// again when it fails for a moment (code-host-calls.ts).

import type { Available } from "@software-factory/core";

import type { Cards } from "../../../cards/cards.ts";
import type { CodeHost } from "../../../code-host.ts";
import { headOf } from "../../../push.ts";
import { commitTurn, publishBranch } from "./branches.ts";
import { codeOf } from "./kept.ts";
import { changedFiles } from "./checks.ts";
import { readCheck } from "./check-file.ts";
import type { CodeHostCall } from "../../../code-host-calls.ts";
import type { BoardCard } from "./decide.ts";
import { uncheckedReason } from "./no-checks.ts";
import { notProvenFor, proofOf } from "./not-proven.ts";
import { lastReviewReady } from "./not-seen.ts";
import {
  answerOfNote,
  notCheckedOf,
  notProvenOf,
  type Note,
  proofOfNote,
} from "./protocol.ts";
import { answerOf } from "./review-answer.ts";
import type { Picture } from "./pictures.ts";
import {
  askedToCheckAgain,
  openOrUpdate,
  type Round,
} from "./pull-requests.ts";
import type { Outcome } from "./walk.ts";

export type HandOverTools = {
  card: BoardCard;
  cards: Cards;
  codeHost: CodeHost;
  // The kits and extensions, to say when no check ran (no-checks.ts).
  available: Available;
  at: { build: () => Promise<{ path: string }> };
  say: (text: string, note: Note) => Promise<void>;
  onActivity: (line: string) => void;
  // The code all tests passed on (kept.ts).
  tested: () => string | undefined;
  stillOurs?: () => Promise<void>;
};

export const CHANGED_SINCE_TESTS =
  "The code changed since all tests passed on it.";

// The calls: one for each ask of GitHub, and one for opening the pull
// request as a whole (it asks a few times).
export type HandOverCalls = { call: CodeHostCall; open: CodeHostCall };

// What the step says: the pull request's description, what the builder did
// not prove (the feature check answers each; without a check they are what
// is open), its pictures, and what this round alone made.
export type Said = {
  description: string;
  doubts: string[];
  pictures: Picture[];
  round: Round;
};

// The whole card's words and pictures, and this round's. A round built
// nothing when the job only caught up with main (it says its own words, a
// clash settled) or hands the card over a second time, main having moved
// (it says nothing more).
export function saidOf({
  own,
  since,
  caughtUp,
  handedOver,
  ...whole
}: Omit<Said, "round"> & {
  own: string;
  since: string | undefined;
  caughtUp: boolean;
  handedOver: boolean;
}): Said {
  const round =
    !caughtUp && !handedOver
      ? {
          text: whole.description,
          pictures: whole.pictures,
          since,
          proof: true,
        }
      : {
          text: handedOver ? "" : own,
          pictures: [],
          since: undefined,
          proof: false,
        };
  return { ...whole, round };
}

export async function openPullRequest(
  tools: HandOverTools,
  said: Said,
  { call, open }: HandOverCalls,
): Promise<Outcome> {
  const { card, cards, codeHost, at } = tools;
  const { description, doubts } = said;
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
    return { kind: "end", to: "done" };
  }
  // What was changed since the tests (a word Try it fixed) is tested before
  // it is pushed; the run file and pictures are pushed as they are.
  await commitTurn(copy, card, tools.onActivity);
  if ((await codeOf(copy)) !== tools.tested())
    return { kind: "fail", report: CHANGED_SINCE_TESTS };
  await tools.stillOurs?.();
  const refused = await publishBranch(copy, card, call);
  if (refused !== null) return { kind: "fail", report: refused };
  // A card says "every check passes" only when checks ran.
  const none = uncheckedReason(copy, tools.available, changed);
  // The proof pictures are linked in the commit that was pushed, so they
  // open after the branch is deleted.
  const pushed = await headOf(copy);
  const found = foundFor(copy, card, doubts, (file) =>
    codeHost.fileLink(pushed, file),
  );
  const built = builtFor(card, said, openSections(found));
  await open(() => openOrUpdate(codeHost, card, built, at, none));
  return { kind: "pass" };
}

// What the pull request says of the build, each part with what is open. Only
// checked again: nothing was built in this round, but the proof is its own.
function builtFor(card: BoardCard, said: Said, open: string[]) {
  const withOpen = (text: string) =>
    [withoutOpenList(text), ...open].filter(Boolean).join("\n\n");
  const round = askedToCheckAgain(card)
    ? { text: "", pictures: [], since: undefined, proof: true }
    : said.round;
  return {
    text: withOpen(said.description),
    pictures: said.pictures,
    round: round.proof ? { ...round, text: withOpen(round.text) } : round,
  };
}

// The list of what is open is the factory's, made from the check's result:
// one the builder wrote into its description is left out.
export function withoutOpenList(description: string): string {
  let leaving = false;
  return description
    .split("\n")
    .filter((line) => {
      if (/^#{2,4} Not proven *$/.test(line)) leaving = true;
      else if (/^#{1,4} /.test(line)) leaving = false;
      return !leaving;
    })
    .join("\n")
    .trim();
}

export type Found = ReturnType<typeof foundFor>;

// What the feature check found: its result kept with the card's runs. A card
// checked before results were kept has none: what its last review-ready note
// carries still holds.
export function foundFor(
  copy: string,
  card: Pick<BoardCard, "number" | "thread">,
  doubts: string[],
  link: (file: string) => string = (file) => file,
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
      waived: false,
    };
  return {
    proof: proofOf(check, link),
    notProven: notProvenFor(check, doubts),
    notChecked: check?.not_checked ?? [],
    answer: answerOf(check),
    limited: check?.limited ?? null,
    waived: Boolean(check?.waived),
  };
}

// The lines of what is open, with how to try each.
export function openLines(found: Found): string[] {
  const tries = new Map(
    (found.proof?.promises ?? [])
      .filter((one) => one.verdict === "not-proven" && one.tryIt)
      .map((one) => [one.short || one.promise, one.tryIt]),
  );
  return found.notProven.map((line) => {
    const how = [...tries].find(([what]) =>
      line.startsWith(what.replace(/[.:;!?]$/, "")),
    )?.[1];
    return how ? `${line} Try it: ${how}` : line;
  });
}

export function listed(title: string, lines: string[]): string[] {
  if (lines.length === 0) return [];
  const bullets = lines.map((line) => `- ${line}`).join("\n");
  return [`**${title}**\n\n${bullets}`];
}

// What is open, as the pull request and the card both say it.
export function openSections(found: Found): string[] {
  return [
    ...listed("Not proven", openLines(found)),
    ...listed("Not checked", found.notChecked),
    ...(found.limited ? [found.limited] : []),
  ];
}
