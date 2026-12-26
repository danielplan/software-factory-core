// The conversation told of its prototypes: when Doodle has built one (or
// could not), the plan's steps that wait for it are done and the board moves
// to what was built. Doodle built it in its own turn and said so in its own message.

import type { ExplorationPrototypes } from "./prototypes.ts";
import type { ExplorationTalks } from "./talks.ts";

export function toldOfPrototypes(
  prototypes: ExplorationPrototypes,
  talks: ExplorationTalks,
): void {
  const { expert } = talks;
  prototypes.whenDone({
    ready: (id, key, made) => {
      talks.does.prototypeDone(id, key, true);
      talks.point(id, made.thing);
    },
    failed: (id, key) => {
      talks.does.prototypeDone(id, key, false);
    },
    heard: (id, line) => {
      expert.news.add(id, line);
    },
  });
}
