// The upkeep of the explorations' prototype copies (prototypes/upkeep.ts):
// a handed-off or dropped exploration's copies go, others once unused for
// the days set (Settings › Prototypes), never one the factory is making or
// running. Looked at when the factory starts (index.ts) and before a
// prototype is made or opened (prototypes.ts).

import type { KobbleStore } from "@software-factory/core";

import type { PrototypeMode } from "../../prototypes/mode.ts";
import { CopyUpkeep } from "../../prototypes/upkeep.ts";
import { removeAfterDays } from "./running-settings.ts";

const BUSY = new Set(["running", "starting"]);

export function upkeepOf(
  options: { project: string; root: string; store: () => KobbleStore },
  mode: PrototypeMode,
): CopyUpkeep {
  return new CopyUpkeep({
    project: options.project,
    finished: (idea) => finishedIn(options.store, idea),
    busy: (idea, key) =>
      mode
        .view(idea)
        .some(
          (run) =>
            run.version.toLowerCase() === key.toLowerCase() &&
            (run.making || BUSY.has(run.state)),
        ),
    days: () => removeAfterDays(options.root),
  });
}

// An exploration handed off or dropped, whose copies all go.
function finishedIn(store: () => KobbleStore, idea: string): boolean {
  try {
    const found = store().get("explorations", idea);
    return found?.status === "handed-off" || found?.status === "dropped";
  } catch {
    return false;
  }
}
