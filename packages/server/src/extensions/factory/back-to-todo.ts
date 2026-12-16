// The owner's words on a card in Review, and the card back in To do: the
// builder walks its line again on the same branch and updates the same pull
// request (Resolve, a change, Check again, Send back).

import { branchOf, type Cards } from "../../cards/cards.ts";
import type { PullRequests } from "../../code-host.ts";
import { Refused } from "../../refused.ts";

export async function backToTodo(
  connected: () => { cards: Cards },
  codeHost: () => PullRequests,
  number: number,
  words: string,
) {
  if (!Number.isInteger(number)) throw new Refused("Say which card.");
  const { cards } = connected();
  const pr = await codeHost().find(branchOf(number));
  if (pr?.state !== "OPEN")
    throw new Refused(`#${String(number)} has no open pull request.`);
  await cards.comment(number, words);
  await cards.move(number, "todo");
  return { moved: "todo" };
}
