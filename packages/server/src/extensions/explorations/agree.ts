// Agreeing on the goal of a card that waits with a question: the words, and
// the plan if the talk wrote one, go on the card as the answer, the card goes
// on, and the exploration is done.

import type { KobbleStore } from "@software-factory/core";

import { text } from "../../asked.ts";
import type { Route } from "../../http.ts";
import type { WorkPlug } from "../../plugs/work.ts";
import { Refused } from "../../refused.ts";
import { explorationOf } from "./actions.ts";

export function agreeRoutes(on: {
  store: () => KobbleStore;
  work: () => Pick<WorkPlug, "answer"> | null;
  changed: () => void;
}): Record<string, Route> {
  return {
    "POST /api/kobble/explorations/agree": async (body) => {
      const id = text(body, "id");
      const goal = text(body, "goal").trim();
      if (goal === "") throw new Refused("Write what you agree on first.");
      const { status, question } = explorationOf(on.store(), id);
      if (status !== "exploring" || !question)
        throw new Refused(`${id} has no question to agree on.`);
      const work = on.work();
      if (!work) throw new Refused("The Factory is not there to go on.");
      // What the talk wrote in the plan goes to the same card with the goal.
      const plan = on.store().plan(id);
      await work.answer(
        question.card,
        [
          `The goal, agreed in Explore (${id}):\n\n${goal}`,
          ...(plan ? [`The plan, as agreed:\n\n${plan}`] : []),
        ].join("\n\n"),
      );
      const now = explorationOf(on.store(), id);
      on.store().put("explorations", {
        ...now,
        status: "handed-off",
        work: question.card,
      });
      on.changed();
      return { agreed: question.card };
    },
  };
}
