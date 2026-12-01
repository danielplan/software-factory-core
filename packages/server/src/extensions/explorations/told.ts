// The conversation told of its prototypes.

import type { ExplorationPrototypes } from "./prototypes.ts";
import type { ExplorationTalks } from "./talks.ts";
import type { ExplorationReviewers } from "./reviewers.ts";

// A prototype made: the kobold reviews it, and a new one the UI expert
// looks at by itself; one that could not be: it says so instead of
// promising it.
export function toldOfPrototypes(
  prototypes: ExplorationPrototypes,
  talks: ExplorationTalks,
  reviewers: ExplorationReviewers,
): void {
  prototypes.whenDone({
    ready: (id, key, made) => {
      talks.review(id, key, made);
      // A prototype made new (not changed): the UI expert raises its hand.
      if (!made.name.startsWith("changed:"))
        reviewers.raise(id, "ui", made.thing);
    },
    failed: (id, key, why) => {
      talks.failed(id, key, why);
    },
  });
}
