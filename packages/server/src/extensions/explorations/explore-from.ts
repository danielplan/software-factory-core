// Explore from here: the team picks an earlier version of a prototype for
// the next change to start from, instead of the current one. The current
// version keeps running meanwhile. Once Tinker starts that change, the
// earlier version's code is put back in the copy (a commit on top of the
// branch, as going back does, so nothing is lost), the board's record of
// the prototype is as it was then, and the new version is made on it: the
// board draws it on the right with an arrow from the version it started
// from. Choosing a variant or adding a way works on the current version,
// so it drops the earlier one picked.

import type { Board, KobbleStore } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { withThing } from "./board-things.ts";
import { goBackTo } from "./going-back.ts";
import { asAt, currentOf, versionAt } from "./history.ts";
import { type Made, prototypeOf } from "./versions.ts";

// The prototype without an earlier version picked.
export function fromCurrent(made: Made): Made {
  const now = { ...made };
  delete now.startsFrom;
  return now;
}

// The board with the version the next change starts from: an earlier one,
// or the current one again (no commit).
export function withStartsFrom(
  board: Board,
  key: string,
  commit: string,
): { board: Board; number: number | null } {
  const made = prototypeOf(board, key);
  if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
  if (!commit)
    return { board: withThing(board, fromCurrent(made)), number: null };
  const { version, number } = versionAt(made, commit);
  if (version.commit === currentOf(made)?.version.commit)
    return { board: withThing(board, fromCurrent(made)), number: null };
  return {
    board: withThing(board, { ...made, startsFrom: version.commit ?? commit }),
    number,
  };
}

// What Tinker makes on: for a change it starts now (fresh), the earlier
// version picked, its code back in the copy and its record on the board;
// else the current version. With the board it makes on.
export async function startingFrom(
  on: {
    project: string;
    store: () => KobbleStore;
    exploration: string;
    key: string;
  },
  making: { given: Board; fresh: boolean },
): Promise<{ board: Board; on: string | undefined }> {
  const store = on.store();
  const given = prototypeOf(making.given, on.key);
  const current = given && currentOf(given)?.version.commit;
  const board = making.fresh ? store.board(on.exploration) : null;
  const made = board && prototypeOf(board, on.key);
  if (!board || !made?.startsFrom)
    return { board: making.given, on: current ?? undefined };
  const { version, number } = versionAt(made, made.startsFrom);
  const from = version.commit ?? made.startsFrom;
  await goBackTo({
    project: on.project,
    exploration: on.exploration,
    made,
    commit: from,
    words: `Prototype ${on.key} of ${on.exploration}: the change starts from version ${String(number)} (${from.slice(0, 12)})`,
  });
  const now = withThing(board, fromCurrent(asAt(made, version)));
  store.saveBoard(on.exploration, now);
  return { board: now, on: from };
}
