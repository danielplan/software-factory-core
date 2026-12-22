// The variant the team works on (decision 0065): when every change asked
// since the variants were made named the same one, and nothing was asked
// for a while, that one is kept and the others go, as Choose this one does.
// Going back to an earlier version brings them back.

import type { Board, KobbleStore } from "@software-factory/core";

import type { PrototypeMode } from "../../prototypes/mode.ts";
import { explorationOf } from "./actions.ts";
import type { ExplorationPrototypes } from "./prototypes.ts";
import type { ExplorationTalks } from "./talks.ts";
import type { Made } from "./versions.ts";

// How long nothing is asked before the others go.
export const QUIET_MS = 15 * 60_000;
// How often it looks.
const LOOK_EVERY_MS = 60_000;

const OPEN = new Set(["waiting", "exploring"]);

// What a change asked does to the variant worked on: one named marks it
// (only while every one named the same); one for all leaves it as it is.
export function workedOnAfter(
  made: Made,
  variant: string | undefined,
  at = new Date().toISOString(),
): Pick<Made, "workedOn"> {
  const was = made.workedOn;
  if (!variant || (made.variants?.length ?? 0) < 2)
    return was ? { workedOn: was } : {};
  const only = !was || (was.only && was.variant === variant);
  return { workedOn: { variant, only, at } };
}

// The variant to keep now, if any: worked on alone, still one of several,
// and quiet for long enough.
export function variantToKeep(made: Made, now: number): string | null {
  const worked = made.workedOn;
  if (!worked?.only) return null;
  if (!made.variants?.some((one) => one.key === worked.variant)) return null;
  if (made.variants.length < 2) return null;
  return now - Date.parse(worked.at) >= QUIET_MS ? worked.variant : null;
}

export type WorkedOptions = {
  // None while the project has no factory yet (the hub serves those too).
  records: () => KobbleStore | null;
  mode: PrototypeMode;
  // Keeps the variant as the baseline (the others go), as Choose this one.
  keep: (exploration: string, key: string, variant: string) => void;
  now?: () => number;
};

// A board that cannot be read (its file does not fit this version) has
// nothing to keep now. It must not stop the look for the other explorations,
// nor end the factory from a timer.
function boardOf(store: KobbleStore, id: string): Board | null {
  try {
    return store.board(id);
  } catch {
    return null;
  }
}

export class WorkedVariants {
  private readonly options: WorkedOptions;
  private timer: NodeJS.Timeout | null = null;

  constructor(options: WorkedOptions) {
    this.options = options;
  }

  start(): void {
    this.timer ??= setInterval(() => {
      this.look();
    }, LOOK_EVERY_MS);
    this.timer.unref();
  }

  // Each open exploration's prototype whose worked-on variant is due, and
  // that nobody is making or testing now.
  look(): void {
    const store = this.options.records();
    if (!store) return;
    const now = this.options.now?.() ?? Date.now();
    for (const one of store.all("explorations")) {
      if (!OPEN.has(one.status)) continue;
      const board = boardOf(store, one.id);
      if (board) this.keepDue(one.id, board, now);
    }
  }

  private keepDue(id: string, board: Board, now: number): void {
    for (const thing of board.things) {
      if (thing.kind !== "prototype") continue;
      const variant = variantToKeep(thing, now);
      if (!variant || this.options.mode.runOf(id, thing.key).making) continue;
      try {
        this.options.keep(id, thing.key, variant);
      } catch {
        // Not now (busy, or gone meanwhile): the next look tries again.
      }
    }
  }

  close(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}

// Started with the explorations: a variant kept this way is chosen by the
// factory, and Doodle hears why the others went.
export function keepWorkedVariants(
  on: {
    store: () => KobbleStore;
    records: () => KobbleStore | null;
    onChange: () => void;
  },
  prototypes: Pick<ExplorationPrototypes, "choose" | "mode">,
  talks: Pick<ExplorationTalks, "expert">,
): WorkedVariants {
  const worked = new WorkedVariants({
    records: on.records,
    mode: prototypes.mode,
    keep: (id, key, variant) => {
      const exploration = explorationOf(on.store(), id);
      prototypes.choose(exploration, key, variant, "factory");
      talks.expert.news.add(
        id,
        [
          `Prototype ${key}: the team asked changes on variant ${variant} only, then nothing for ${String(QUIET_MS / 60_000)} minutes,`,
          "so it was kept and the other variants went from the board;",
          "their code is still in the prototype's copy: take it out with your next change to it.",
          "Going back to an earlier version brings them back.",
        ].join(" "),
      );
      on.onChange();
    },
  });
  worked.start();
  return worked;
}
