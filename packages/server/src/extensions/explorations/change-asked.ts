// A change asked for on a prototype, kept with it on the board (its
// `changes`), so the list of what the team asked for stays with the version;
// a change named for one variant marks it worked on (worked-variants.ts).

import type { KobbleStore } from "@software-factory/core";
import { Refused } from "../../refused.ts";
import { withThing } from "./board-things.ts";
import { prototypeOf } from "./versions.ts";
import { workedOnAfter } from "./worked-variants.ts";

// What the team asked, and the variant it is for when it is one's.
export type ChangeAsked = [request: string, variant?: string];

export function keepChangeAsked(
  store: KobbleStore,
  exploration: string,
  key: string,
  ...[request, variant]: ChangeAsked
): string {
  const board = store.board(exploration);
  const made = prototypeOf(board, key);
  if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
  store.saveBoard(
    exploration,
    withThing(board, {
      ...made,
      changes: [...(made.changes ?? []), request.trim()],
      ...workedOnAfter(made, variant),
    }),
  );
  // What Tinker is asked: for that variant only, when one is named.
  return variant ? `On variant ${variant} only: ${request}` : request;
}
