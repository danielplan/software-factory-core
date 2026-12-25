// What the board's rules decided, done on the board: their moves (to Done
// always; the rest while the builder is on), stuck marks and comments.

import type { Cards } from "../../../cards/cards.ts";
import type { Decision } from "./decide.ts";
import { markComment } from "./protocol.ts";

export async function applyDecision(
  cards: Cards,
  decision: Decision,
  building: boolean,
): Promise<void> {
  if (building)
    for (const number of decision.stuck) await cards.markStuck?.(number, true);
  for (const move of decision.moves)
    if (move.stage === "done" || building)
      await cards.move(move.number, move.stage);
  if (building)
    for (const c of decision.comments)
      await cards.comment(c.number, markComment(c.body, c.note));
}
