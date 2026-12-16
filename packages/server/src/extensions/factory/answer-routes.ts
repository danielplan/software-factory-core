// The buttons under a card's answer in Review (builder/review-answer.ts):
// "I tried it, it works" keeps the owner's word on the card; "Check again"
// puts the card back in To do with what the check is to try for real, and the
// builder walks only the feature check again; "Send back to the builder" puts
// it back with the fault as the change to make, and the owner's sentence.
// Merge is in merge-routes.ts.

import type { Route } from "../../http.ts";
import type { Cards } from "../../cards/cards.ts";
import type { PullRequests } from "../../code-host.ts";
import { Refused } from "../../refused.ts";
import { backToTodo } from "./back-to-todo.ts";
import { notSeenIn } from "./builder/not-seen.ts";
import { markComment } from "./builder/protocol.ts";
import {
  checkAgainText,
  SEND_BACK_ASK,
  TRIED_WORDS,
} from "./builder/review-answer.ts";

const numberOf = (body: unknown): number => {
  const number = Number((body as { number?: unknown } | null)?.number);
  if (!Number.isInteger(number)) throw new Refused("Say which card.");
  return number;
};

export function answerRoutes(
  connected: () => { cards: Cards },
  codeHost: () => PullRequests,
): Record<string, Route> {
  // The card's answer, as its last review-ready note gives it; a card that
  // is not in Review has none.
  const answerOf = async (number: number) => {
    const card = await connected().cards.show(number);
    const answer =
      card.stage === "review" ? notSeenIn(card.comments).answer : null;
    if (!answer)
      throw new Refused(`#${String(number)} has no answer to act on.`);
    return answer;
  };
  return {
    "POST /api/kobble/factory/tried": async (body) => {
      const number = numberOf(body);
      const answer = await answerOf(number);
      if (answer.kind === "ready")
        throw new Refused(`#${String(number)} is ready to merge already.`);
      await connected().cards.comment(
        number,
        markComment(TRIED_WORDS, "tried"),
      );
      return { tried: number };
    },
    "POST /api/kobble/factory/check-again": async (body) => {
      const number = numberOf(body);
      const { kind, tryReal } = await answerOf(number);
      if (kind !== "check-again" || !tryReal)
        throw new Refused(`#${String(number)} does not need a second check.`);
      return await backToTodo(
        connected,
        codeHost,
        number,
        checkAgainText(tryReal),
      );
    },
    "POST /api/kobble/factory/send-back": async (body) => {
      const number = numberOf(body);
      const { kind, say } = await answerOf(number);
      if (kind !== "broken")
        throw new Refused(`#${String(number)} has no fault to send back.`);
      const added = (body as { text?: unknown }).text;
      const owner = typeof added === "string" ? added.trim() : "";
      const words = [`${SEND_BACK_ASK}\n\n${say}`.trim(), owner]
        .filter(Boolean)
        .join("\n\n");
      return await backToTodo(connected, codeHost, number, words);
    },
  };
}
