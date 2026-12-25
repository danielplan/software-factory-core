// What happens when Doodle's turn is over: what it built is committed and
// checked, whether the turn was answered, stopped or failed (what it made
// stays). A change the Expert asked for that Doodle did not build
// is over, and Doodle's question goes under its answer.

import type { Talk } from "../../coach/talk.ts";
import type { Asking } from "./asks.ts";
import type { ExpertDoes } from "./expert-does.ts";
import type { Makers } from "./makers.ts";

export async function turnOver(
  on: {
    maker: Makers | null;
    does: ExpertDoes;
    asking: Asking;
  },
  turn: { id: string; talk: Talk; answered: boolean },
): Promise<void> {
  const { id, talk, answered } = turn;
  await on.maker?.finish(id, {
    said: talk.messages.findLast((one) => one.from === "coach")?.text ?? "",
    problem: talk.problem,
  });
  on.does.prototypeDone(id, null, false);
  on.asking.turnEnded(id, answered);
}
