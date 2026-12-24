import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { withPlan } from "../src/cards/cards.ts";
import { type Kept, pretendClaude } from "./builder-stage.ts";

// Card 4 waiting in To do, and an agent that builds it at once.
export function cardFour() {
  const kept = new Map<number, Kept>([
    [
      4,
      {
        title: "Four",
        stage: "todo",
        body: withPlan("Four.", "Add FOUR.md."),
        comments: [],
      },
    ],
  ]);
  const { claude } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "FOUR.md"), "x");
    return "Built.\nSTATUS: done";
  });
  return { kept, claude };
}
