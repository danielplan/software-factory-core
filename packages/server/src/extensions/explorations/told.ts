// The conversation told of its prototypes: Tinker says in the chat what it
// starts, what waits for it, and what it made or could not make; a new
// prototype, or a bigger change, is a moment for the Expert; once Tinker
// and the Expert are done, Doodle follows up (talks.ts).

import type { ExplorationPrototypes } from "./prototypes.ts";
import type { ExplorationTalks } from "./talks.ts";

export function toldOfPrototypes(
  prototypes: ExplorationPrototypes,
  talks: ExplorationTalks,
): void {
  const { tinker, expert } = talks;
  prototypes.whenDone({
    started: (id, key, change) => {
      tinker.started(id, key, change);
    },
    queued: (id, key, change) => {
      tinker.queued(id, key, change);
    },
    ready: (id, key, made) => {
      talks.does.prototypeDone(id, key, true);
      expert.tinkerDone(id, key, tinker.ready(id, key, made));
      // Once the Expert has looked: Doodle follows up, unless it raised a
      // point (the team answers that first).
      expert.afterLook(id, (pointed) => {
        if (!pointed) talks.followUp(id);
      });
    },
    failed: (id, key, why) => {
      talks.does.prototypeDone(id, key, false);
      tinker.failed(id, key, why);
    },
    heard: (id, line) => {
      tinker.news.add(id, line);
    },
  });
}
