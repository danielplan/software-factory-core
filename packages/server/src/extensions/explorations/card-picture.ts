// The live picture on an exploration's card: the last picture the server took
// of the running prototype's opening page (version-pictures.ts takes one each
// time the prototype changes), so the card shows the prototype itself and not
// the board in small. The agreed prototype's, else the newest one's that has one; none
// when no picture was taken (no browser, it did not start), and the board's
// preview stays.

import { existsSync } from "node:fs";
import { join } from "node:path";

import type { Board } from "@software-factory/core";

import { pictureName } from "./version-pictures.ts";

export type CardPicture = { name: string; at: string };

export function cardPicture(
  kobble: string,
  exploration: string,
  board: Board,
): CardPicture | null {
  const prototypes = board.things.flatMap((thing) =>
    thing.kind === "prototype" ? [thing] : [],
  );
  // The agreed ones first, then the newest.
  const order = [
    ...prototypes.filter((one) => one.agreed),
    ...prototypes.filter((one) => !one.agreed).reverse(),
  ];
  for (const one of order) {
    const taken = (one.history ?? []).findLast(
      (version) => version.commit && (version.pictures?.length ?? 0) > 0,
    );
    if (!taken?.commit) continue;
    const name = pictureName(one.key, taken.commit, taken.pictures?.[0] ?? "");
    const file = join(
      kobble,
      "explorations",
      exploration,
      "looks",
      "versions",
      name,
    );
    if (existsSync(file)) return { name, at: taken.at };
  }
  return null;
}
