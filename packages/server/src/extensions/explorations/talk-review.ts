// What the talk with Doodle has to do with things on the board beside
// its own tools: Doodle calls one
// over on the team's word (its call_reviewer tool), and a new choice about
// how it works behind the screens makes the tech expert raise its hand.

import type { Board, KobbleStore } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import type { BoardTools } from "./board-tools.ts";
import { completed } from "./board-things.ts";
import { REVIEWER_NAMES } from "./review-prompt.ts";
import type { Call } from "./reviewers.ts";

// What the talk needs of the reviewers: calling one over and one raising
// its hand.
export type Reviewing = {
  call: (exploration: string, call: Call) => { id: string };
  panel: (exploration: string, called: "doodle") => { id: string };
  raise: (exploration: string, by: Call["by"]) => unknown;
};

export function callingReviewer(
  makers: { reviewing: Reviewing } | null,
  exploration: string,
): BoardTools["callReviewer"] {
  return (call) => {
    const reviewer = makers?.reviewing;
    if (!reviewer) throw new Refused("No reviewer can be called here.");
    if (call.by === "all") {
      const round = reviewer.panel(exploration, "doodle");
      return `The UI, product and tech experts are looking at everything (${round.id}), each on their own; their short list lands on the Reviews panel in a few minutes, and you hear it with the team's next words.`;
    }
    const review = reviewer.call(exploration, {
      ...call,
      by: call.by,
      called: "doodle",
    });
    const to = call.on ? ` to ${call.on}` : "";
    return `The ${REVIEWER_NAMES[call.by]} is coming over${to} (${review.id}); its notes land on the board in a minute or two, and you hear them with the team's next words.`;
  };
}

// A new choice about how it works behind the screens: the tech expert
// raises its hand (it looks at the whole board, this first).
export function raisedByChoice(
  makers: { reviewing: Reviewing } | null,
  exploration: string,
  before: Board,
  after: Board,
): void {
  const drawn = after.things.find(
    (one) =>
      one.kind === "choice" &&
      one.area === "tech" &&
      !before.things.some((was) => was.id === one.id),
  );
  if (drawn) makers?.reviewing.raise(exploration, "tech");
}

// A thing the kobold names (to point at it): refused when it is not on the
// board.
export function onTheBoard(
  store: KobbleStore,
  exploration: string,
  thing: string,
): void {
  const found = store.get("explorations", exploration);
  if (!found) throw new Refused(`There is no exploration “${exploration}”.`);
  if (
    !completed(found, store.board(exploration)).things.some(
      (one) => one.id === thing,
    )
  )
    throw new Refused(`There is no thing “${thing}” on the board.`);
}
