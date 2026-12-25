// A card the board no longer needs: replaced by the one that does it now, or
// deleted. Either way the issue stays on GitHub, closed, so it is found.

import type { Card } from "../../cards/cards.ts";
import { answer, type Cli } from "../../github-cli.ts";
import { Refused } from "../../refused.ts";

export type Closing = {
  find: (number: number) => Promise<{ card: Card; item: { id: string } }>;
  comment: (number: number, text: string) => Promise<void>;
  close: (number: number) => Promise<void>;
  gh: (args: string[]) => Promise<string>;
};

// A closed card opened again, in the Backlog.
export const reopening = (
  cli: Cli,
  repository: string,
  cards: { move: (number: number, stage: "backlog") => Promise<void> },
): { reopen: (number: number) => Promise<void> } => ({
  reopen: async (number) => {
    answer(
      await cli.run(["issue", "reopen", String(number), "--repo", repository]),
    );
    await cards.move(number, "backlog");
  },
});

// Closed as not planned, with a note on both cards pointing to the other.
export async function replaceCard(
  on: Closing,
  number: number,
  by: number,
): Promise<void> {
  if (number === by) throw new Refused("A card can't replace itself.");
  await on.find(number);
  await on.find(by);
  await on.comment(number, `Replaced by #${String(by)}, which does this now.`);
  await on.comment(by, `Replaces #${String(number)}.`);
  await on.close(number);
}

// Closed as not planned and taken off the board; `board`: its number and
// owner, as `gh project item-delete` takes them.
export async function removeCard(
  on: Closing,
  number: number,
  board: string[],
): Promise<void> {
  const { card, item } = await on.find(number);
  if (card.stage === "doing")
    throw new Refused(
      `The builder is on #${String(number)}: stop it before deleting the card.`,
    );
  if (!card.closed) await on.close(number);
  await on.gh(["project", "item-delete", ...board, "--id", item.id]);
}
