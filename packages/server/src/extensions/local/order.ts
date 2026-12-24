// The order of a local board's cards: each record's place, and its number
// until it was ever moved.

import type { KobbleStore, LocalCard } from "@software-factory/core";

// In the board's order.
export function inBoardOrder(store: KobbleStore): LocalCard[] {
  const rank = (one: LocalCard) => one.order ?? one.number;
  return store
    .all("cards")
    .sort((a, b) => rank(a) - rank(b) || a.number - b.number);
}

// Right after another card in the board's order, or on top (null). Both cards
// are on the board.
export function placeRecord(
  store: KobbleStore,
  moved: LocalCard,
  after: number | null,
): void {
  const others = inBoardOrder(store).filter(
    (one) => one.number !== moved.number,
  );
  const at = others.findIndex((one) => one.number === after) + 1;
  others.splice(at, 0, moved);
  for (const [index, card] of others.entries())
    if (card.order !== index + 1)
      store.put("cards", { ...card, order: index + 1 });
}
