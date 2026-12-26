// What the kobold who talks with the team can have done with the
// running app, as the routes give it (makers.ts): made, its addresses set
// and looked at, its data written, and the hand-off.

import {
  askOverMinutes,
  type KobbleStore,
  runsApp,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { addressSet } from "./address.ts";
import { dropExploration, explorationOf } from "./actions.ts";
import { type HandedOff, handOffAnswer } from "./hand-off-result.ts";
import { notStartingIn, type PrototypeKeeper } from "./keeper.ts";
import type { Makers } from "./makers.ts";
import { withAddresses } from "./addresses.ts";
import type { ExplorationPrototypes } from "./prototypes.ts";
import { writeData } from "./run-app-data.ts";
import type { ExplorationWorlds } from "./worlds.ts";

export type HandOffNow = (
  id: string,
  asked?: { split?: boolean; planned?: boolean },
) => Promise<HandedOff>;

// What the kobold who talks with the team can have done: the copy to build
// in, what is done when its turn is over, and handing the exploration off.
export function makersFor(
  options: { root: string; store: () => KobbleStore; onChange: () => void },
  handOffNow: HandOffNow,
  on: {
    prototypes: ExplorationPrototypes;
    worlds: ExplorationWorlds;
    keeper: PrototypeKeeper;
  },
): Makers {
  const { store } = options;
  const { prototypes, ...situations } = on;
  const explorationIn = (id: string) => explorationOf(store(), id);
  const done = <T>(made: T): T => {
    options.onChange();
    return made;
  };
  return {
    making: (id) => prototypes.beingMade(id),
    notStarting: (id) => notStartingIn(prototypes.mode.view(id)),
    start: async (id, asked) =>
      done(await prototypes.start(explorationIn(id), asked)),
    address: (id, prototype, address) =>
      done(addressSet(prototypes.mode, store(), id, prototype, address)),
    ...statesMakers(store, prototypes, options.onChange, situations.worlds),
    finish: async (id, turn) => {
      const kept = await prototypes.finish(explorationIn(id), turn);
      options.onChange();
      return kept;
    },
    // Handed off by the kobold, on the team's yes: as the button does; not
    // while it builds a prototype (its copy goes with the hand-off).
    handOff: async (id, split) => {
      if (prototypes.beingMade(id).length > 0)
        throw new Refused(
          "A prototype is being built: hand off once your answer is done.",
        );
      return handOffAnswer(
        await handOffNow(id, { split: split === true }),
        askOverMinutes(options.root),
      );
    },
    drop: async (id) => {
      const kept = await dropExploration(store(), id, prototypes);
      options.onChange();
      return kept;
    },
    release: (id, thing) => {
      const made = store()
        .board(id)
        .things.find((one) => one.id === thing);
      if (made && runsApp(made)) prototypes.release(id, made.key);
    },
  };
}

// What Doodle does with a card's addresses and data: lists them, has the
// factory open them, writes the made-up data, and hears what was wrong
// (states-held.ts).
function statesMakers(
  store: () => KobbleStore,
  prototypes: ExplorationPrototypes,
  onChange: () => void,
  worlds: ExplorationWorlds,
): Pick<Makers, "addresses" | "check" | "data" | "sentBack" | "stopped"> {
  return {
    addresses: (id, prototype, addresses) => {
      store().saveBoard(
        id,
        withAddresses(store().board(id), prototype, addresses),
      );
      onChange();
    },
    check: (id, prototype) => prototypes.states.look(id, prototype),
    data: (id, asked) => {
      const said = writeData(worlds, id, asked);
      onChange();
      return said;
    },
    sentBack: (id) => prototypes.states.take(id),
    stopped: (id) => {
      prototypes.states.forget(id);
    },
  };
}
