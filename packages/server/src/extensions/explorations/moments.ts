// The moments of a prototype: the states of the feature, each an address in
// the running prototype that opens exactly that moment. Doodle lists them
// with the `prototype` tool (`states`), builds the way in to each, and the
// frame's State row opens one at a click. The made-up data sets worth
// showing for this feature are named beside them (`data`, kept as the
// prototype's `states`); none named, none shown.

import type { Board } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { withThing } from "./board-things.ts";
import { type Made, prototypeOf } from "./versions.ts";

export type MomentsAsked = {
  moments?: NonNullable<Made["moments"]>;
  // The keys of the data sets (situations) this feature looks different with.
  data?: string[];
};

const MOST = 8;

// The prototype with its moments set (and its named data sets, when given):
// refused, saying why, when one cannot be opened or two share a name.
export function withMoments(
  board: Board,
  key: string,
  asked: MomentsAsked,
): Board {
  const made = prototypeOf(board, key);
  if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
  const next: Made = { ...made };
  const { moments, data } = asked;
  if (moments) {
    checked(moments);
    next.moments = moments.map(({ name, opens }) => ({
      name: name.trim(),
      opens,
    }));
  }
  if (data) {
    if (data.length > 0) next.states = [...new Set(data)].slice(0, MOST);
    else delete next.states;
  }
  return withThing(board, next);
}

function checked(moments: NonNullable<Made["moments"]>): void {
  if (moments.length === 0)
    throw new Refused(
      "Give the states of the feature: each a name and where it opens.",
    );
  if (moments.length > MOST)
    throw new Refused(
      `At most ${String(MOST)} states: keep the ones that look or behave differently.`,
    );
  const seen = new Set<string>();
  for (const { name, opens } of moments) {
    if (!/^[/#?][^\s]*$/.test(opens))
      throw new Refused(
        `“${name}” opens at ${opens}: give an address inside the prototype (/path?what=it-needs, or #page).`,
      );
    const same = name.trim().toLowerCase();
    if (seen.has(same))
      throw new Refused(`Two states are named “${name}”: name each moment.`);
    seen.add(same);
  }
}
