// How many plan lines are Doodle's idea (core's `isDoodlesIdea`: not agreed,
// not left to Doodle by the team's "you decide"). They stand out on the plan
// and are counted on the Plan button: nothing is handed off before the team
// has answered each one (the server holds it back too, card.ts).

import type { ExplorationPage } from "@/api/client";

import { isDoodlesIdea } from "../../../../core/src/kobble/plan.ts";

export { isDoodlesIdea };

export function doodlesIdeaCount(card: ExplorationPage["card"]): number {
  if (!card) return 0;
  return [...card.product, ...card.uiux, ...card.tech, ...card.testing].filter(
    isDoodlesIdea,
  ).length;
}
