// To do has one order, the one the builder builds in: a card is put on top of
// it or right after another one. The page and `card order` both do it here.

import { Refused } from "../refused.ts";
import type { Cards } from "./cards.ts";

// `after` null: on top.
export async function orderCard(
  cards: Cards,
  number: number,
  after: number | null,
): Promise<void> {
  if (!cards.place)
    throw new Refused("This board's cards cannot be put in order.");
  if (number === after) throw new Refused("A card can't come after itself.");
  const todo = new Set(
    (await cards.list())
      .filter((card) => card.stage === "todo" && !card.closed)
      .map((card) => card.number),
  );
  for (const one of [number, after])
    if (one !== null && !todo.has(one))
      throw new Refused(`#${String(one)} is not in To do.`);
  await cards.place(number, after);
}
