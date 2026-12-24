// The cards merged or closed: their folders go, the builder's and their
// prototype's, with everything beside them, also what was left after a folder
// had gone. What a folder holds that the code host does not is saved there
// first; a folder whose work cannot be saved stays.

import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { changedFiles } from "@software-factory/core";

import { cardCopy, homeOf } from "../../../prototypes/copies.ts";
import {
  besideOf,
  CARD_ENTRY,
  cardCopyName,
  confirmed,
  isBusy,
  type ListedCard,
  removeCardFolder,
} from "./card-folders.ts";
import { holdsOwnWork, type SavedWork } from "./saved-work.ts";

// A card's prototype, or anything beside it: `issue-7`, `issue-7-demo`.
const PROTOTYPE_ENTRY = /^issue-(\d+)($|[-.])/;

export type Finishing = {
  project: string;
  // The folder the builder's copies are in.
  copies: string;
  // Whether a card the board no longer lists is closed; unknown when not
  // given, and then nothing of it goes.
  closed?: (number: number) => Promise<boolean>;
  // Whether a job is on the card.
  busy: (number: number) => boolean;
  // Saves the builder's folder's work and takes the folder away.
  retire: (number: number) => Promise<void>;
  saved: SavedWork;
  tell: (line: string) => void;
};

export async function clearFinished(
  on: Finishing,
  cards: readonly ListedCard[],
): Promise<void> {
  for (const number of numbersWithFolders(on.project, on.copies)) {
    if (on.busy(number) || !(await finished(on, number, cards))) continue;
    const folder = join(on.copies, cardCopyName(number));
    if (existsSync(folder)) await on.retire(number);
    else await clearBeside(on, folder);
    await clearPrototype(on, number);
  }
}

// The cards something on this computer belongs to.
export function numbersWithFolders(
  project: string,
  copies: string,
): Set<number> {
  const numbers = new Set<number>();
  for (const [folder, entry] of [
    [copies, CARD_ENTRY],
    [homeOf(project), PROTOTYPE_ENTRY],
  ] as const)
    for (const name of existsSync(folder) ? readdirSync(folder) : []) {
      const found = entry.exec(name)?.[1];
      if (found) numbers.add(Number(found));
    }
  return numbers;
}

async function finished(
  on: Finishing,
  number: number,
  cards: readonly ListedCard[],
): Promise<boolean> {
  const card = cards.find((one) => one.number === number);
  if (card) return card.closed || card.stage === "done";
  return (await on.closed?.(number).catch(() => false)) === true;
}

// The card's prototype (`software-factory prototype #7`): as the builder's
// folder, but one a program runs in stays, as a person may be looking at it.
async function clearPrototype(on: Finishing, number: number): Promise<void> {
  const { folder } = cardCopy(on.project, number);
  if (!existsSync(join(folder, ".git"))) {
    await clearBeside(on, folder);
    return;
  }
  try {
    if (await isBusy(folder)) {
      on.tell(`Left ${folder} as it is: a program runs in it.`);
      return;
    }
    await confirmed(folder);
    const copy = { path: folder, uncommitted: () => changedFiles(folder) };
    if ((await holdsOwnWork(copy)) && !(await on.saved.save(copy, number))) {
      on.tell(
        `Left ${folder} as it is: it holds work, and other work is saved for its card already.`,
      );
      return;
    }
    await removeCardFolder(on.project, folder, { keepData: false });
  } catch (error) {
    on.tell(`Could not take ${folder} away: ${String(error)}`);
  }
}

// What is left beside a folder that is gone (or never was).
async function clearBeside(on: Finishing, folder: string): Promise<void> {
  if (existsSync(folder) || besideOf(folder).length === 0) return;
  try {
    await removeCardFolder(on.project, folder, { keepData: false });
  } catch (error) {
    on.tell(`Could not take ${folder} away: ${String(error)}`);
  }
}
