// What happens when Doodle's turn is over: what it built is committed and
// checked, whether the turn was answered, stopped or failed (what it made
// stays). A turn that changed a prototype leaves the card in line with it:
// when Doodle did not write the card in the turn, it is written now
// (card-update.ts). A change the Expert asked for that Doodle did not build
// is over, and Doodle's question goes under its answer.

import type { KobbleStore, Claude } from "@software-factory/core";

import type { Talk } from "../../coach/talk.ts";
import type { Asking } from "./asks.ts";
import { followsTurn } from "./card-update.ts";
import type { ExpertDoes } from "./expert-does.ts";
import type { Makers } from "./makers.ts";

export async function turnOver(
  on: {
    claude: Claude;
    project: string;
    store: () => KobbleStore;
    onChange: () => void;
    maker: Makers | null;
    does: ExpertDoes;
    asking: Asking;
  },
  turn: { id: string; talk: Talk; answered: boolean; cardBefore: string },
): Promise<void> {
  const { id, talk, answered, cardBefore } = turn;
  const kept = await on.maker?.finish(id, {
    said: talk.messages.findLast((one) => one.from === "coach")?.text ?? "",
    problem: talk.problem,
  });
  if (await followsTurn(on, id, { kept, cardBefore })) on.onChange();
  on.does.prototypeDone(id, null, false);
  on.asking.turnEnded(id, answered);
}
