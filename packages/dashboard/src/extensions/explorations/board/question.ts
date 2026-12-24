// The question in the chat that a thing of the board shows (decision 0110):
// the board reads the same record the chat does. A thing that waits for the
// team has a blue ring and says so; once answered it says that.

import type { ExplorationPage } from "@/api/client";

import { isQuestion } from "../../../../../core/src/kobble/ask.ts";

export type Waiting = "waiting" | "answered";

// The last question naming the thing, if one does.
export function questionOf(page: ExplorationPage, thing: string) {
  return page.talk.messages
    .map((one) => one.ask)
    .findLast((ask) => ask && isQuestion(ask) && ask.shows?.includes(thing));
}

export const waitingWords = {
  waiting: "explore.board.waitingForYou",
  answered: "explore.board.answered",
} as const;
