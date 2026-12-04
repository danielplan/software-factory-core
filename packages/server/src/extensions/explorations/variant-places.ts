// A prototype's variants, while there are two or more to compare, are each
// a card of their own on the board (the page draws them under the
// prototype's card). Their cards are named `<prototype id>~<variant key>`;
// a person moving one keeps its place with the prototype (`variantPlaces`).

import type { Board } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { thingOf, withThing } from "./board-things.ts";

const VARIANT_CARD = /^(.+)~([A-Z])$/;

export function isVariantCard(id: string): boolean {
  return VARIANT_CARD.test(id);
}

// A variant's card put where the person dropped it.
export function movedVariant(
  board: Board,
  act: { id: string; x: number; y: number },
): { board: Board; said: string } {
  const [, id = "", key = ""] = VARIANT_CARD.exec(act.id) ?? [];
  const made = thingOf(board, id);
  if (
    made.kind !== "prototype" ||
    !made.variants?.some((one) => one.key === key)
  )
    throw new Refused(`${id} has no variant ${key}.`);
  return {
    board: withThing(board, {
      ...made,
      variantPlaces: { ...made.variantPlaces, [key]: { x: act.x, y: act.y } },
    }),
    said: `Moved variant ${key} of ${id}.`,
  };
}
