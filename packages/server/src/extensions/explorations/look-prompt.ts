// A look's first words: the exploration as the store has it now, the
// reviewer's own notes before (to build on, never to repeat) and what it
// learned about the team (review-prompt.ts says how they are put).

import type { KobbleStore, Review } from "@software-factory/core";

import { explorationOf } from "./actions.ts";
import { productPicture } from "./product-picture.ts";
import { reviewPrompt } from "./review-prompt.ts";
import { learnedOf, reviewsOf } from "./review-files.ts";

export function lookPrompt(
  on: { store: () => KobbleStore; root: string; project: string },
  exploration: string,
  review: Review,
): string {
  const store = on.store();
  const before = reviewsOf(store, exploration).reviews.filter(
    (one) =>
      one.id !== review.id && one.by === review.by && one.notes.length > 0,
  );
  return reviewPrompt({
    exploration: explorationOf(store, exploration),
    board: store.board(exploration),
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
