// Where a card of To do lands when it is dragged or put on top: the board as
// it shows meanwhile, and the card it goes after. Without screens, checked on
// its own.

import type { FactoryView } from "../../api/schemas/factory.ts";

// `after` null: on top.
export type Move = { number: number; after: number | null };

// Asks for a move.
export type MoveCard = (number: number, after: number | null) => void;

// The cards with one moved; unchanged when it, or the card it goes after, is
// not among them.
function placed<T extends { number: number }>(
  cards: T[],
  { number, after }: Move,
): T[] {
  const card = cards.find((one) => one.number === number);
  const others = cards.filter((one) => one.number !== number);
  const at = others.findIndex((one) => one.number === after) + 1;
  if (!card || (after !== null && at === 0)) return cards;
  return others.toSpliced(at, 0, card);
}

// The board with the moves not saved yet; a column none touches stays the
// same object, so it does not draw again.
export function moved(view: FactoryView, moves: Move[]): FactoryView {
  if (moves.length === 0) return view;
  return {
    ...view,
    columns: view.columns.map((column) =>
      column.id === "todo"
        ? { ...column, cards: moves.reduce(placed, column.cards) }
        : column,
    ),
  };
}

// A card dropped above or below another one of the column (`own`, by number,
// as shown): the card it then comes after; undefined when it stays where it
// is. One that left the column while it was dragged is still asked for, so
// the board says why it cannot move.
export function dropAfter(
  own: number[],
  number: number,
  target: number,
  below: boolean,
): number | null | undefined {
  if (number === target) return undefined;
  const others = own.filter((one) => one !== number);
  const at = others.indexOf(target) + (below ? 1 : 0);
  const after = others[at - 1] ?? null;
  const from = own.indexOf(number);
  return from >= 0 && after === (own[from - 1] ?? null) ? undefined : after;
}
