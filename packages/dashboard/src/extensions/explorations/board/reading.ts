// When the board is still empty: nothing drawn on it yet but the problem
// and the goal, which are always there. Then one quiet line says that
// Doodle draws there once it understands the idea; what Doodle does while
// it reads is in the chat, step by step.

import type { ExplorationPage } from "@/api/client";

export function boardIsEmpty(page: ExplorationPage): boolean {
  return (
    page.exploration.status !== "waiting" &&
    page.board.things.every(
      (thing) => thing.kind === "problem" || thing.kind === "goal",
    )
  );
}
