// The owner's controls on a card, from the Factory page
// (builder/card-controls.ts): Pause, Resume and Back to To do on a card that
// is building, Carry on now on a paused one, Build here on a card another
// computer's factory holds; Take it back and Close card on a stuck one.

import type { Route } from "../../http.ts";
import { Refused } from "../../refused.ts";
import type { CardControls, CloseWhy } from "./builder/card-controls.ts";

function numberOf(body: unknown): number {
  const number = Number((body as { number?: unknown } | null)?.number);
  if (!Number.isInteger(number)) throw new Refused("Say which card.");
  return number;
}

export function cardControlRoutes(
  controls: () => CardControls,
): Record<string, Route> {
  return {
    "POST /api/work/pause": (body) => controls().pause(numberOf(body)),
    "POST /api/work/resume": (body) => controls().resume(numberOf(body)),
    "POST /api/work/carry-on": (body) => controls().carryOn(numberOf(body)),
    "POST /api/work/let-in": (body) => controls().letIn(numberOf(body)),
    "POST /api/work/back-to-todo": (body) =>
      controls().backToTodo(numberOf(body)),
    "POST /api/work/build-here": (body) => controls().buildHere(numberOf(body)),
    "POST /api/work/take-back": (body) => controls().takeBack(numberOf(body)),
    "POST /api/work/close": (body) => {
      const why = (body as { why?: unknown } | null)?.why;
      if (why !== "done" && why !== "not-needed")
        throw new Refused("Say whether it is done already or not needed.");
      return controls().close(numberOf(body), why satisfies CloseWhy);
    },
  };
}
