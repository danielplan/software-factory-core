// A look's first words: the exploration as the store has it now, the
// reviewer's own notes before (to build on, never to repeat) and what it
// learned about the team (review-prompt.ts says how they are put).

import type { KobbleStore, Review } from "@software-factory/core";

import { explorationOf } from "./actions.ts";
import { productPicture } from "./product-picture.ts";
import { changedSince, reviewPrompt } from "./review-prompt.ts";
import { learnedOf, reviewsOf } from "./review-files.ts";

export function lookPrompt(
  on: { store: () => KobbleStore; root: string; project: string },
  exploration: string,
  review: Review,
): string {
  const store = on.store();
  const others = reviewsOf(store, exploration).reviews.filter(
    (one) => one.id !== review.id && one.by === review.by,
  );
  const before = others.filter((one) => one.notes.length > 0);
  const board = store.board(exploration);
  return reviewPrompt({
    exploration: explorationOf(store, exploration),
    board,
    changed: changedSince(board, others.at(-1)?.saw ?? null),
    card: store.card(exploration),
    review,
    root: on.root,
    before,
    learned: learnedOf(store).lines.filter(
      (line) => line.by === review.by || line.by === "all",
    ),
    products: productPicture(on.root, on.project),
  });
}

// It reads the product, the prototype's branch (git show, git diff) and
// the web for what the product cannot tell it; it changes nothing.
export const LOOK_RIGHTS = {
  readOnly: true,
  tools: ["Read", "Grep", "Glob", "Bash", "WebSearch", "WebFetch"],
  deny: [
    "Read(**/.env*)",
    "Bash(git push:*)",
    "Bash(git commit:*)",
    "Bash(git checkout:*)",
    "Bash(git switch:*)",
    "Bash(git reset:*)",
    "Bash(git merge:*)",
    "Bash(rm:*)",
    "Bash(mv:*)",
    "Bash(npm:*)",
    "Bash(npx:*)",
  ],
};
