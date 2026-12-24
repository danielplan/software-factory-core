// A card's branch open in a copy that is not the factory's (a person works
// on it there): said once, with where, and the card waits in Backlog,
// stuck, where the owner can take it back or close it (card-controls.ts).
// Then nothing is built.

import type { Cards } from "../../../cards/cards.ts";
import { branchOf } from "../../../cards/cards.ts";
import type { BoardCard } from "./decide.ts";
import { heldInComment } from "./protocol.ts";

export async function byHand(
  card: BoardCard,
  at: {
    build: () => Promise<{
      heldElsewhere: (branch: string) => Promise<string | null>;
    }>;
  },
  cards: Pick<Cards, "move" | "comment" | "markStuck">,
): Promise<boolean> {
  const branch = branchOf(card.number);
  const where = await (await at.build()).heldElsewhere(branch);
  if (where === null) return false;
  await cards.comment(
    card.number,
    heldInComment(
      [
        `The branch \`${branch}\` is open in \`${where}\`, which is not one of the factory's copies:`,
        "someone works on this card by hand there, so the builder leaves it to them.",
        "To free it, switch that folder to another branch (`git switch main`) and move the card to **To do**, or:",
        "**Take it back** on the Factory page (when that copy has nothing uncommitted) hands it back to the builder;",
        "**Close card** closes it when it is done already or not needed.",
      ].join(" "),
      where,
    ),
  );
  await cards.markStuck?.(card.number, true);
  await cards.move(card.number, "backlog");
  return true;
}
