// What a card in Review was not seen to do, read back from its last
// review-ready note: the lines the factory wrote (not-proven.ts) and the
// feature check's proof list. The proof is the truth when the note has one,
// so a card that went to Review under an older rule (the builder's own doubts
// set its mark) follows the new one: only a promise the check did not prove,
// or the owner's word that no proof is needed, is something not seen.

import type { Card } from "../../../cards/cards.ts";
import type { Message } from "../../../code-host.ts";
import type { BoardCard } from "./decide.ts";
import { OWNER_WAIVED, whatOf } from "./not-proven.ts";
import {
  answerOfNote,
  notCheckedOf,
  notProvenOf,
  proofOfNote,
  readNote,
  type NotSeenItem,
  type NotSeenSummary,
  type Proof,
  type ReviewAnswer,
} from "./protocol.ts";
import {
  decideAnswer,
  mergeAsk,
  ownerTried,
  triedAnswer,
} from "./review-answer.ts";

type Thread = readonly Pick<Message, "body">[];

export type NotSeen = {
  items: NotSeenItem[];
  // What the feature check lists as not checked (no promise of the card).
  notChecked: string[];
  // How many promises the check listed; null with no proof list.
  of: number | null;
  // What to do next (review-answer.ts); null for a card with no feature check.
  answer: ReviewAnswer | null;
};

// The last review-ready note's own marks: what it says was not proven, and
// the proof list it carries.
export function lastReviewReady(
  thread: Thread,
): Pick<Message, "body"> | undefined {
  return thread.findLast((m) => readNote(m.body) === "review-ready");
}

const plainItem = (what: string): NotSeenItem => ({
  what,
  why: "",
  tryIt: "",
});

// What was not seen, as items: the proof's promises not proven (the short
// words, why, how to try it), and, with a proof, the owner's word when no
// promise says it; without a proof, the lines the note carries.
export function notSeenOf(
  proof: Proof | null,
  lines: string[],
): Pick<NotSeen, "items" | "of"> {
  if (proof === null) return { items: lines.map(plainItem), of: null };
  const items = proof.promises
    .filter((one) => one.verdict === "not-proven")
    .map((one): NotSeenItem => ({
      what: whatOf(one),
      why: one.why,
      tryIt: one.tryIt,
      ...(one.see ? { see: one.see } : {}),
    }));
  const owner = lines.filter((line) => line.startsWith(OWNER_WAIVED));
  return {
    items: items.length > 0 ? items : owner.map(plainItem),
    of: proof.promises.length,
  };
}

export function notSeenIn(thread: Thread): NotSeen {
  const found = lastReviewReady(thread);
  if (!found) return { items: [], notChecked: [], of: null, answer: null };
  const proof = proofOfNote(found.body);
  const seen = notSeenOf(proof, notProvenOf(found.body));
  // The check's answer on the note, corrected by what the proof says; one
  // from before the answers is worked out from the proof.
  const answer = decideAnswer(
    proof,
    answerOfNote(found.body),
    seen.items.length,
  );
  return {
    ...seen,
    notChecked: notCheckedOf(found.body),
    answer: answer && ownerTried(thread) ? triedAnswer() : answer,
  };
}

// What Merge asks before it merges, one line each: nothing when the answer
// is Merge's own, else the answer's sentence or what was not seen.
export function notProvenIn(thread: Thread): string[] {
  const seen = notSeenIn(thread);
  const lines = seen.items.map((one) =>
    one.why ? `${one.what}: ${one.why}` : one.what,
  );
  return mergeAsk(seen.answer, lines);
}

export function proofIn(thread: Thread): Proof | null {
  const found = lastReviewReady(thread);
  return found ? proofOfNote(found.body) : null;
}

// What the board card says: how many were not seen, of how many, and the
// first one (the check lists the card's promises most important first).
export function summaryOf(seen: NotSeen): NotSeenSummary | null {
  const [first] = seen.items;
  if (!first && !seen.answer) return null;
  return {
    count: seen.items.length,
    of: seen.of,
    line: first?.what ?? "",
    answer: seen.answer,
  };
}

// The cards in Review whose last note says something was not seen, with
// what to say on the board.
export function unprovenCards(
  board: readonly {
    number: number;
    stage: string | null;
    thread: Thread;
  }[],
): Map<number, NotSeenSummary> {
  const marks = new Map<number, NotSeenSummary>();
  for (const card of board) {
    if (card.stage !== "review") continue;
    const summary = summaryOf(notSeenIn(card.thread));
    if (summary) marks.set(card.number, summary);
  }
  return marks;
}

// The same for the listed cards, reading only those in Review: while the
// builder is off the board is not worked, but Review still shows the mark.
export async function unprovenIn(
  listed: Card[],
  read: (cards: Card[]) => Promise<BoardCard[]>,
): Promise<Map<number, NotSeenSummary>> {
  const review = listed.filter((card) => card.stage === "review");
  return unprovenCards(await read(review));
}
