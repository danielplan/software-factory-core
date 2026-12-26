// The build line's "Can it be merged?" step: Try it's word decides. The card
// goes on to Merge when it says it works (also with lines still open) and the
// team chose Auto-merge; the owner's own Merge counts as that yes, but never
// for a broken card. A page with nothing ticked is not merged by itself. Else
// the card waits in Review.

import { branchOf } from "../../../cards/cards.ts";
import type { Proven, Verdict } from "../../../page-view.ts";
import { changedFiles } from "./checks.ts";
import {
  type HandOverCalls,
  type HandOverTools,
  linkedPage,
} from "./hand-over.ts";
import { codeOf } from "./kept.ts";
import { builtWords, uncheckedReason } from "./no-checks.ts";
import { pageOf } from "./page-file.ts";
import { provenOf, readPage, someProven } from "./page.ts";
import { askedToMerge } from "./pull-requests.ts";
import { pageMark } from "./review-note.ts";
import type { Outcome } from "./walk.ts";

export type ProvenTools = HandOverTools & {
  // Try it's word on the card.
  word?: () => Verdict | undefined;
  // Its sentence for the person, with "needs you".
  sentence?: () => string | undefined;
  // What Try it found when it looked again in this job or one cut off.
  triedAgain?: () => { changes?: string } | undefined;
  // Whether the team chose Auto-merge, read when the question is asked.
  mergeOnGreen?: () => boolean;
};

const LOOKED_AGAIN_CHANGES =
  "Try it looked again after the product changed and says it is broken";
const LOOKED_AGAIN_ASKS =
  "Try it looked again after the product changed and no longer says it works";

export async function askIfProven(
  tools: ProvenTools,
  calls: HandOverCalls,
): Promise<Outcome> {
  const why = await whyNotMerged(tools);
  if (why === null) return { kind: "pass" };
  await toReview(tools, calls, why);
  return { kind: "end", to: "review" };
}

// Why the card waits in Review; null: it is merged.
export async function whyNotMerged(tools: ProvenTools): Promise<string | null> {
  const again = tools.triedAgain?.();
  return again?.changes === undefined
    ? await whyOpen(tools, again !== undefined)
    : LOOKED_AGAIN_CHANGES;
}

// Why the card waits in Review ("" when nothing more needs saying); null: it
// is merged. `again`: Try it looked again after the owner's last word, so
// their Merge covers it only while the word is still "works".
async function whyOpen(
  tools: ProvenTools,
  again: boolean,
): Promise<string | null> {
  const word = tools.word?.();
  if (word === "broken") return "";
  if (askedToMerge(tools.card))
    return again && word !== "works" ? LOOKED_AGAIN_ASKS : null;
  if (word !== "works" || !tools.mergeOnGreen?.()) return "";
  const copy = (await tools.at.build()).path;
  return someProven(pageOf(copy, tools.card.number))
    ? null
    : "Nothing on its page is ticked";
}

// The card ends in Review: its note says how much was proven, and carries
// the page, so the card shows it. `why`: why a card that was to be merged was
// not.
export async function toReview(
  tools: ProvenTools,
  { call }: HandOverCalls,
  why = "",
): Promise<void> {
  const { card, cards, codeHost, at } = tools;
  const copy = (await at.build()).path;
  const text = await linkedPage(copy, card.number, codeHost);
  const page = readPage(text);
  const word = tools.word?.() ?? null;
  const made = await call(() => codeHost.find(branchOf(card.number)));
  const base = await call(() => codeHost.baseBranch());
  const changed = await changedFiles(copy, base);
  // A card never says "every check passes" before they did: one stopped on
  // its way through the merge line says so.
  const { says, advice } =
    tools.tested() === (await codeOf(copy))
      ? builtWords(uncheckedReason(copy, tools.available, changed))
      : { says: "Built; not every check has passed on it yet", advice: "" };
  const proven = provenOf(page);
  const sentence = word === "needs you" ? (tools.sentence?.() ?? "") : "";
  const note = [
    `${says}: ${made?.url ?? "The pull request"} is ready for your review. ${summaryLine(word, proven)}${waits(word, sentence, why, tools.mergeOnGreen?.() === true)}${advice}`,
    text,
    pageMark({ page, word, ...(sentence ? { say: sentence } : {}) }),
  ];
  await call(() =>
    tools.say(note.filter(Boolean).join("\n\n"), "review-ready"),
  );
  await call(() => cards.move(card.number, "review"));
}

const WORDS: Record<Verdict, string> = {
  works: "Works",
  "needs you": "Needs you",
  broken: "Broken",
};

function summaryLine(word: Verdict | null, proven: Proven | null): string {
  if (!proven) return "Its page does not say what was tried.";
  const open = proven.open.length;
  const tried =
    open === 0
      ? `all ${String(proven.total)} tried`
      : `${String(open)} not tried`;
  return word
    ? `${WORDS[word]}, ${tried}.`
    : `${tried[0]?.toUpperCase() ?? ""}${tried.slice(1)}.`;
}

function waits(
  word: Verdict | null,
  sentence: string,
  why: string,
  auto: boolean,
): string {
  if (why) return ` ${why}, so it waits for you.`;
  if (word === "needs you")
    return ` ${sentence || "A person has to look before it is merged."}`;
  if (word === "broken") return " Try it says it is broken.";
  return auto ? "" : " Auto-merge is off, so it waits for you.";
}
