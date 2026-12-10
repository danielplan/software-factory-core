// The board as the rules need it (decide.ts): every card that is not done,
// with its text and its thread, and its pull request where the builder
// opened one. Cards that are done, or in the backlog, need no more reading,
// but for the stuck ones there (what the builder said shows on them).
// Which issues Kobble waits for "did it work?" about comes from the records.
// A card the tracker says has not changed since it was last read (its
// changedAt) is not read again: its text and thread come from `kept`.

import {
  type Card,
  type CardDetail,
  type Cards,
  isStuck,
} from "../../../cards/cards.ts";
import { branchOf } from "../../../cards/cards.ts";
import type { BoardCard } from "./decide.ts";
import type { PullRequests } from "../../../code-host.ts";

const READ: readonly (string | null)[] = [
  "planning",
  "todo",
  "doing",
  "review",
];

// The cards' text and thread as last read, by card, with when the card
// had last changed then.
export class KeptDetails {
  private readonly kept = new Map<
    number,
    { changedAt: string; detail: CardDetail }
  >();

  async of(card: Card, cards: Cards): Promise<CardDetail> {
    const there = this.kept.get(card.number);
    if (card.changedAt && there?.changedAt === card.changedAt)
      return there.detail;
    const detail = await cards.show(card.number, card);
    if (card.changedAt)
      this.kept.set(card.number, { changedAt: card.changedAt, detail });
    return detail;
  }

  // Only the cards still on the board are kept.
  keepOnly(listed: Card[]): void {
    const on = new Set(listed.map((card) => card.number));
    for (const number of this.kept.keys())
      if (!on.has(number)) this.kept.delete(number);
  }
}

export async function snapshotOf(
  listed: Card[],
  { cards, pullRequests }: { cards: Cards; pullRequests: PullRequests },
  waiting: ReadonlySet<number>,
  kept: KeptDetails = new KeptDetails(),
): Promise<BoardCard[]> {
  kept.keepOnly(listed);
  const read: BoardCard[] = new Array<BoardCard>(listed.length);
  let next = 0;
  const reader = async () => {
    for (let at = next++; at < listed.length; at = next++) {
      const card = listed[at];
      if (card)
        read[at] = await boardCard(card, cards, pullRequests, waiting, kept);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, reader));
  return read;
}

// Cards read side by side: a board of many cards, one after the other, kept
// the builder from starting anything for minutes after every reading.
const AT_ONCE = 4;

async function boardCard(
  card: Card,
  cards: Cards,
  pullRequests: PullRequests,
  waiting: ReadonlySet<number>,
  kept: KeptDetails,
): Promise<BoardCard> {
  const plain: BoardCard = {
    number: card.number,
    title: card.title,
    url: card.url,
    body: "",
    stage: card.stage,
    closed: card.closed,
    agreedInText: false,
    waitsFor: card.waitsFor,
    thread: [],
    pullRequest: null,
    awaitsAnswer: waiting.has(card.number),
    labels: card.labels,
    stuck: isStuck(card.labels),
  };
  const read =
    READ.includes(card.stage) || (plain.stuck && card.stage === "backlog");
  if (card.closed || !read) return plain;
  const detail = await kept.of(card, cards);
  const found =
    card.stage === "doing" || card.stage === "review"
      ? await pullRequests.find(branchOf(card.number))
      : null;
  return {
    ...plain,
    body: detail.body,
    agreedInText: detail.agreed,
    thread: detail.comments.map((c) => ({ ...c, where: "card" })),
    pullRequest: found && {
      ...found,
      thread:
        found.state === "OPEN" ? await pullRequests.said(found.number) : [],
    },
  };
}
