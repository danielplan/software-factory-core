// The conversation told of its prototypes.

import type { ExplorationPrototypes } from "./prototypes.ts";
import type { ExplorationTalks } from "./talks.ts";
import type { ExplorationReviewers } from "./reviewers.ts";

// A prototype made: the kobold reviews it, and the UI expert looks at it
// by itself; one that could not be: it says so instead of
// promising it.
export function toldOfPrototypes(
  prototypes: ExplorationPrototypes,
  talks: ExplorationTalks,
  reviewers: ExplorationReviewers,
): void {
  prototypes.whenDone({
    ready: (id, key, made) => {
      talks.review(id, key, made);
      // A prototype made or changed: the UI expert raises its hand (at
      // most once in a while, and only when something is new to it).
      reviewers.raise(id, "ui");
    },
    failed: (id, key, why) => {
      talks.failed(id, key, why);
    },
  });
}
