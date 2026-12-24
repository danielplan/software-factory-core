// A card put right after another one in the board's order, or on top: GitHub
// keeps one order of all the project's items.

import type { Cli } from "../../github-cli.ts";
import { Refused } from "../../refused.ts";
import { cardOf, type Project } from "./items.ts";
import { type Place, putAfter } from "./on-board.ts";

export async function placeCard(
  cli: Cli,
  board: Parameters<typeof cardOf>[1],
  { id, items }: Project,
  // The items of the cards just made here, which the board may not list yet.
  added: ReadonlyMap<number, Place>,
  { number, after }: { number: number; after: number | null },
): Promise<void> {
  const itemOf = (one: number) => {
    const listed = items.find((item) => cardOf(item, board)?.number === one);
    const itemId = added.get(one)?.itemId ?? listed?.id;
    if (itemId) return itemId;
    throw new Refused(`There is no card #${String(one)} on the board.`);
  };
  const at = { projectId: id, itemId: itemOf(number) };
  await putAfter(cli, at, after === null ? null : itemOf(after));
}
