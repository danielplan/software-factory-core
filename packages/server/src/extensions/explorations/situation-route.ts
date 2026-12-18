// The situation switch on a prototype's frame: the prototype's made-up data
// started again from another situation. With the exploration's shared world,
// every open prototype shows it within seconds (world-route.ts); a
// prototype with its own demo (`prototype.situations` in factory.json)
// starts again through its reset command, told the situation, and the board
// shows its page again when it is up.

import { field } from "../../asked.ts";
import type { Route } from "../../http.ts";
import { Refused } from "../../refused.ts";
import type { PrototypeKeeper } from "./keeper.ts";
import type { ExplorationPrototypes } from "./prototypes.ts";
import type { ExplorationWorlds } from "./worlds.ts";

// What the switch on the prototype's frame offers.
export function situationsShown(worlds: ExplorationWorlds, id: string) {
  const { kind, names, current, reads } = worlds.situationsOf(id);
  return {
    kind,
    reads,
    names: names.map(({ key, name, about }) => ({ key, name, about })),
    current,
    switches: worlds.switches(id),
  };
}

// A prototype's made-up data switched to a situation: the project's own demo
// starts again through its reset command; the exploration's world changes
// for every prototype that reads it. The frame's switch and Doodle's
// `situation` action are this one thing.
export async function switchSituation(
  on: {
    worlds: ExplorationWorlds;
    prototypes: ExplorationPrototypes;
    keeper: PrototypeKeeper;
  },
  where: { id: string; key: () => string },
  situation: string,
): Promise<unknown> {
  const { id } = where;
  if (on.worlds.kind() === "own") {
    // The prototype is asked for only here: the shared world needs none.
    const key = where.key();
    on.keeper.used(id, key);
    return { run: await on.prototypes.mode.switchTo(id, key, situation) };
  }
  try {
    on.worlds.switchTo(id, situation);
  } catch (error) {
    if (error instanceof Error && !(error instanceof Refused))
      throw new Refused(error.message);
    throw error;
  }
  return undefined;
}

type Button = (act: (body: unknown) => unknown) => Route;

export function situationRoutes(
  button: Button,
  on: {
    worlds: ExplorationWorlds;
    prototypes: ExplorationPrototypes;
    keeper: PrototypeKeeper;
  },
  of: { id: (body: unknown) => string; key: (body: unknown) => string },
): Record<string, Route> {
  const { id, key } = of;
  return {
    "POST /api/kobble/explorations/situation": button((body) =>
      switchSituation(
        on,
        { id: id(body), key: () => key(body) },
        field(body, "situation"),
      ),
    ),
  };
}
