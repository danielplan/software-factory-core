// A change asked for on a prototype, kept with it on the board (its
// `changes`), so the list of what the team asked for stays with the version.

import type { KobbleStore } from "@software-factory/core";
import { Refused } from "../../refused.ts";
import { withThing } from "./board-things.ts";
import { prototypeOf, withBasis } from "./versions.ts";

export function keepChangeAsked(
  store: KobbleStore,
  exploration: string,
  key: string,
  basedOn: readonly string[] | undefined,
  request: string,
): string {
  // What it is built from is joined first: a thing that is not on the board
  // refuses before anything is kept.
  const board = withBasis(store.board(exploration), key, basedOn);
  const made = prototypeOf(board, key);
  if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
  store.saveBoard(
    exploration,
    withThing(board, {
      ...made,
      changes: [...(made.changes ?? []), request.trim()],
    }),
  );
  return request;
}
