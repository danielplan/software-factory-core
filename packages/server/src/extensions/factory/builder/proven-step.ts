// The build line's "Can it be merged?" step: the card goes on to Merge only
// when Try it said it works, every line on its page is ticked and the team
// chose Auto-merge; the owner's own Merge counts as that yes, but never for a
// broken card, nor for what a second look found after their Merge (the
// product changed: try-step.ts). Else the card waits in Review. Kobble reads
// the word and the ticks, and nothing else.

import { branchOf } from "../../../cards/cards.ts";
import type { Page, Verdict } from "../../../page-view.ts";
import { changedFiles } from "./checks.ts";
import type { BoardCard } from "./decide.ts";
import {
  type HandOverCalls,
  type HandOverTools,
  linkedPage,
} from "./hand-over.ts";
import { builtWords, uncheckedReason } from "./no-checks.ts";
import { pageOf } from "./page-file.ts";
import { allProven, provenOf, readPage } from "./page.ts";
import { askedToMerge } from "./pull-requests.ts";
import { pageMark, reviewedIn } from "./review-note.ts";
import type { Outcome } from "./walk.ts";

export type ProvenTools = HandOverTools & {
  // Try it's word on the card.
  word?: () => Verdict | undefined;
  // What Try it found when it looked again in this job or one cut off.
  triedAgain?: () => { changes?: string } | undefined;
  // Whether the team chose Auto-merge, read when the question is asked.
  mergeOnGreen?: () => boolean;
};

const LOOKED_AGAIN_CHANGES =
  "Try it looked again after the product changed and says it is broken";
const LOOKED_AGAIN_OPEN =
  "Try it looked again after the product changed, and something is open that was not when you pressed Merge";

export async function askIfProven(
  tools: ProvenTools,
  calls: HandOverCalls,
): Promise<Outcome> {
  const again = tools.triedAgain?.();
  const why =
    again?.changes === undefined
      ? await whyOpen(tools, again !== undefined)
      : LOOKED_AGAIN_CHANGES;
  if (why === null) return { kind: "pass" };
  await toReview(tools, calls, why);
  return { kind: "end", to: "review" };
}

// Why the card waits in Review ("" when nothing more needs saying); null: it
// is merged. `again`: Try it looked again after the owner's last word, so
// their Merge does not cover what that look found open.
async function whyOpen(
  tools: ProvenTools,
  again: boolean,
): Promise<string | null> {
  const word = tools.word?.();
  if (word === "broken") return "";
  const copy = (await tools.at.build()).path;
  const page = pageOf(copy, tools.card.number);
  const asked = askedToMerge(tools.card);
  if (asked && !(again && newlyOpen(page, tools.card))) return null;
  if (asked) return LOOKED_AGAIN_OPEN;
  return tools.mergeOnGreen?.() && word === "works" && allProven(page)
    ? null
    : "";
}

// Whether something is open that the owner did not see on the card's last
// note in Review.
function newlyOpen(page: Page, card: Pick<BoardCard, "thread">): boolean {
  const seen = provenOf(reviewedIn(card.thread)?.page ?? null);
  const known = new Set(seen?.open ?? []);
  return (provenOf(page)?.open ?? []).some((one) => !known.has(one));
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
  const { says, advice } = builtWords(
    uncheckedReason(copy, tools.available, changed),
  );
  const proven = provenOf(page);
  const note = [
    `${says}: ${made?.url ?? "The pull request"} is ready for your review. ${summaryLine(proven)}${waits(word, why, tools.mergeOnGreen?.() === true)}${advice}`,
    text,
    pageMark({ page, word }),
  ];
  await call(() =>
    tools.say(note.filter(Boolean).join("\n\n"), "review-ready"),
  );
  await call(() => cards.move(card.number, "review"));
}

function summaryLine(proven: ReturnType<typeof provenOf>): string {
  if (!proven) return "Its page does not say what was proven.";
  const { total, open } = proven;
  return open.length === 0
    ? `All ${String(total)} proven.`
    : `${String(open.length)} of ${String(total)} not proven.`;
}

function waits(word: Verdict | null, why: string, auto: boolean): string {
  if (why) return ` ${why}, so it waits for you.`;
  if (word === "needs you") return " A person has to look before it is merged.";
  if (word === "broken") return " Try it says it is broken.";
  return auto ? "" : " Auto-merge is off, so it waits for you.";
}
