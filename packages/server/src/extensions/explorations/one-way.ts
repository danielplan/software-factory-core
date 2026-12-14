// A prototype of one way, beside one of a choice's options (versions.ts):
// when there is one obvious way, there is nothing to choose, so the board
// shows the prototype without a choice (decision 0064).

import type { Board } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { withThing } from "./board-things.ts";
import type { Way } from "./deeper.ts";
import {
  choicePrototype,
  explorationPrototype,
  freeKey,
  type Made,
  prototypeBranch,
  withBasis,
} from "./versions.ts";

// One way, without a choice (decision 0064): when there is one obvious way,
// the prototype is that way alone, its one variant, with no choice drawn and
// no arrow into it. Another idea next to it is a variant added later
// (the prototype tool's variant), still without a choice.
export function wayPrototype(
  board: Board,
  exploration: string,
  way: Way,
  opens?: string,
): { board: Board; key: string } {
  const ongoing = explorationPrototype(board);
  if (ongoing)
    throw new Refused(
      `This exploration has prototype ${ongoing.key} already: change it, or add the other way next to it as a variant (the prototype tool, variant).`,
    );
  const key = freeKey(board, "A");
  const name = way.name.trim();
  const difference = way.difference.trim();
  const made: Made = {
    id: `prototype-${key.toLowerCase()}`,
    kind: "prototype",
    agreed: false,
    place: null,
    by: "person",
    key,
    name,
    difference,
    branch: prototypeBranch(exploration, key),
    tests: [],
    variants: [{ key: "A", name, difference }],
    variant: "A",
    ...(opens ? { opens } : {}),
  };
  return { board: withThing(board, made), key };
}

// The prototype planned: of a choice (its id), or of one way.
export function plannedFrom(
  board: Board,
  exploration: string,
  asked: {
    from: string | Way;
    keys: string[];
    opens?: string;
    basedOn?: readonly string[];
  },
): { board: Board; key: string; change?: string } {
  const { from, keys, opens, basedOn } = asked;
  const planned =
    typeof from === "string"
      ? choicePrototype(board, exploration, from, keys, opens)
      : wayPrototype(board, exploration, from, opens);
  // Joined to what it is built from as it goes on the board.
  return { ...planned, board: withBasis(planned.board, planned.key, basedOn) };
}
