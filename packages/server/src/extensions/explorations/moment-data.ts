// The made-up data a prototype shows, as a moment of its states needs it: the
// situation it shows now (a project's own demo keeps one per prototype, any
// other product shares the exploration's world), and bringing it to another.
// A moment is saved with the data it was made with, and the factory brings
// that data back before it opens the moment (state-check.ts), as the frame
// does when the team picks the moment after a data set.

import type { PrototypeMode } from "../../prototypes/mode.ts";
import type { ExplorationWorlds } from "./worlds.ts";

export type DataHeld = {
  // The situation the prototype shows now; none when the product has none.
  now: (exploration: string, key: string) => string | null;
  // The prototype's data brought to a situation (waited for); one the
  // product does not know, or the one it is in already, changes nothing.
  bring: (exploration: string, key: string, data: string) => Promise<void>;
};

export function dataHeldBy(
  worlds: ExplorationWorlds,
  mode: PrototypeMode,
): DataHeld {
  const now = (exploration: string, key: string) =>
    worlds.kind() === "own"
      ? mode.situationOf(exploration, key)
      : worlds.situationsOf(exploration).current;
  return {
    now,
    bring: async (exploration, key, data) => {
      const { names } = worlds.situationsOf(exploration);
      if (!names.some((one) => one.key === data)) return;
      if (now(exploration, key) === data) return;
      if (worlds.kind() === "own") await mode.switchTo(exploration, key, data);
      else worlds.switchTo(exploration, data);
    },
  };
}
