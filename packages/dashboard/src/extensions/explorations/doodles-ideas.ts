// Which plan lines are Doodle's idea: not agreed by the team and not left to
// Doodle by their "you decide". They stand out on the plan and are counted
// on the Plan button: nothing is handed off before the team has answered
// each one (the server holds it back too, card.ts).

import type { ExplorationPage } from "@/api/client";

type Card = NonNullable<ExplorationPage["card"]>;

export function isDoodlesIdea(line: Card["product"][number]): boolean {
  return !line.agreed && !line.handedOver;
}

// How many lines are Doodle's idea, in every part of the plan.
export function doodlesIdeaCount(card: Card | null): number {
  if (!card) return 0;
  return [...card.product, ...card.uiux, ...card.tech, ...card.testing].filter(
    isDoodlesIdea,
  ).length;
}
