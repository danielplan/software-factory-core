// What the talk with Doodle has to do with things on the board beside its
// own tools: a new choice about how it works behind the screens (a moment
// for the Expert), and a thing Doodle names to point at.

import type { Board, KobbleStore } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { completed } from "./board-things.ts";

// A tech choice just drawn: one whose options differ in how it works
// behind the screens (data, sign-in, payments, outside services); none
// when no new one was.
export function techChoiceDrawn(before: Board, after: Board): string | null {
  return (
    after.things.find(
      (one) =>
        one.kind === "choice" &&
        one.area === "tech" &&
        !before.things.some((was) => was.id === one.id),
    )?.id ?? null
  );
}

// A thing the kobold names (to point at it): refused when it is not on the
// board.
export function onTheBoard(
  store: KobbleStore,
  exploration: string,
  thing: string,
): void {
  const found = store.get("explorations", exploration);
  if (!found) throw new Refused(`There is no exploration “${exploration}”.`);
  if (
    !completed(found, store.board(exploration)).things.some(
      (one) => one.id === thing,
    )
  )
    throw new Refused(`There is no thing “${thing}” on the board.`);
}
