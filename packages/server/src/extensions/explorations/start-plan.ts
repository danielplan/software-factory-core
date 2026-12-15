// What a start of a prototype is about: which prototype (by its key), what
// is asked of it, and whether it is new. The board is changed to say so: a
// change asked is kept with the prototype, a new one gets its own branch.

import type { Exploration, KobbleStore } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { keepChangeAsked } from "./change-asked.ts";
import type { StartAsked } from "./makers.ts";
import { plannedFrom } from "./one-way.ts";
import { withOwnBranch } from "./own-branch.ts";

export type StartPlan = {
  key: string;
  change: string | undefined;
  fresh: boolean;
};

export function startPlan(
  on: { store: KobbleStore; project: string },
  exploration: Exploration,
  asked: StartAsked,
  // Refused when the prototype cannot be worked on now.
  workable: (key: string) => void,
): StartPlan {
  const { store } = on;
  const change = asked.change?.trim() || undefined;
  if (asked.prototype) {
    const key = asked.prototype.trim().toUpperCase();
    workable(key);
    keepChangeAsked(
      store,
      exploration.id,
      key,
      asked.basedOn,
      change ?? "changed",
      asked.variant,
    );
    return { key, change, fresh: false };
  }
  if (!asked.from) throw new Refused("Give a choice, a way, or the prototype.");
  const planned = plannedFrom(store.board(exploration.id), exploration.id, {
    ...asked,
    from: asked.from,
    keys: asked.options,
  });
  if (planned.change) {
    workable(planned.key);
    store.saveBoard(exploration.id, planned.board);
    return { key: planned.key, change: planned.change, fresh: false };
  }
  store.saveBoard(
    exploration.id,
    withOwnBranch(on.project, planned.board, planned.key),
  );
  return { key: planned.key, change, fresh: true };
}
