// The branches of the prototypes the explorations made, in the factory's
// records: the environment makes them in its project, as they are once the
// prototypes are made (a prototype whose branch is nowhere was never made).

import { KobbleStore } from "@software-factory/core";

export function prototypeBranches(factory: string): string[] {
  const store = new KobbleStore(factory);
  return store
    .all("explorations")
    .flatMap((exploration) => store.board(exploration.id).things)
    .flatMap((thing) => (thing.kind === "prototype" ? [thing.branch] : []));
}
