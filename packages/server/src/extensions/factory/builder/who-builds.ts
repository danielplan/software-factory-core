// Who builds a card in In progress, shown on the card: the account whose
// factory said it started in the card's current round, and whether that is
// this factory. Several factories may build from one board (the owner's
// computer and a teammate's); the start comment is the claim, so it says
// who has the card even when the card's assignees still name earlier ones.

import type { Cards } from "../../../cards/cards.ts";
import type { Message } from "../../../code-host.ts";
import { builderOf, claimingStart } from "./claim.ts";
import type { BoardCard } from "./decide.ts";

export type BuiltBy = { who: string; here: boolean };

export function whoBuilds(
  card: Pick<BoardCard, "stage" | "thread">,
  me: string | undefined,
): BuiltBy | null {
  if (card.stage !== "doing") return null;
  const start: Message | undefined = claimingStart(card.thread);
  if (!start?.author) return null;
  const claim = builderOf(start.body);
  // A start that names no factory is an older factory's, taken as this
  // one's (as takenByAnother does).
  return { who: start.author, here: claim === null || claim === me };
}

// Who builds each card in In progress, as last read, for the cards' view.
// A card this factory built that left In progress (Review, stuck, a
// question) has its account taken off again, so the card's assignees name
// only who builds it now.
export class SeenBuilders {
  private readonly by = new Map<number, BuiltBy>();

  note(
    board: BoardCard[],
    factory: { builder?: string; cards: Pick<Cards, "unassign"> },
  ): void {
    const before = new Map(this.by);
    this.by.clear();
    for (const card of board) {
      const builtBy = whoBuilds(card, factory.builder);
      if (builtBy) this.by.set(card.number, builtBy);
    }
    for (const [number, was] of before)
      if (was.here && !this.by.has(number))
        void factory.cards.unassign?.(number).catch(() => undefined);
  }

  of(number: number): { builtBy: BuiltBy | null } {
    return { builtBy: this.by.get(number) ?? null };
  }
}
