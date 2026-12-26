// The states of a running app are addresses in it, each with a plain name:
// Doodle lists them on the card (run_app, addresses), builds the way in to
// each, and the card's frame opens one at a tap.

import { type Board, runningName } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { withThing } from "./board-things.ts";
import { type Made, prototypeOf } from "./versions.ts";

export type Address = NonNullable<Made["moments"]>[number];

const MOST = 8;

export function withAddresses(
  board: Board,
  key: string,
  addresses: readonly Address[],
): Board {
  const made = prototypeOf(board, key);
  if (!made) throw new Refused(`No card on the board runs the app as ${key}.`);
  if (made.kind !== "card")
    throw new Refused(
      `${runningName(made)} is from before and is only read: run the app on a new card.`,
    );
  checked(addresses);
  return withThing(board, {
    ...made,
    moments: addresses.map(({ name, opens, icon, about }) => ({
      name: name.trim(),
      opens,
      ...(icon ? { icon } : {}),
      ...(about?.trim() ? { about: about.trim() } : {}),
    })),
  });
}

function checked(addresses: readonly Address[]): void {
  if (addresses.length === 0)
    throw new Refused(
      "Give each address the card can open, with a plain name for it.",
    );
  if (addresses.length > MOST)
    throw new Refused(
      `At most ${String(MOST)} addresses: keep the ones that look or behave differently.`,
    );
  const seen = new Set<string>();
  for (const { name, opens } of addresses) {
    if (!/^[/#?][^\s]*$/.test(opens))
      throw new Refused(
        `“${name}” opens at ${opens}: give an address inside the app (/path?what=it-needs, or #page).`,
      );
    const same = name.trim().toLowerCase();
    if (seen.has(same))
      throw new Refused(`Two addresses are named “${name}”: name each one.`);
    seen.add(same);
  }
}
