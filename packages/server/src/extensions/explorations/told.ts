// The conversation told of its prototypes: Tinker says in the chat what it
// starts, what waits for it, and what it made or could not make.

import type { ExplorationPrototypes } from "./prototypes.ts";
import type { ExplorationTalks } from "./talks.ts";
import type { ExplorationReviewers } from "./reviewers.ts";

export function toldOfPrototypes(
  prototypes: ExplorationPrototypes,
  talks: ExplorationTalks,
  reviewers: ExplorationReviewers,
): void {
  const { tinker } = talks;
  prototypes.whenDone({
    started: (id, key, change) => {
      tinker.started(id, key, change);
    },
    queued: (id, key, change) => {
      tinker.queued(id, key, change);
    },
    ready: (id, key, made) => {
      tinker.ready(id, key, made);
      // A prototype made or changed: the UI expert raises its hand (at
      // most once in a while, and only when something is new to it).
      reviewers.raise(id, "ui");
    },
    failed: (id, key, why) => {
      tinker.failed(id, key, why);
    },
  });
}
