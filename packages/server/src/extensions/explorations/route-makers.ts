// What the kobold who talks with the team can have done with the
// exploration's prototypes, as the routes give it (makers.ts): made, kept,
// their states set and looked at, and the hand-off.

import { PLAN_PARTS, planNow } from "./plan-text.ts";
import { askOverMinutes, type KobbleStore } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { addressSet } from "./address.ts";
import { dropExploration, explorationOf } from "./actions.ts";
import { type HandedOff, handOffAnswer } from "./hand-off-result.ts";
import { notStartingIn, type PrototypeKeeper } from "./keeper.ts";
import type { Makers } from "./makers.ts";
import { withMoments } from "./moments.ts";
import type { ExplorationPrototypes } from "./prototypes.ts";
import { switchSituation } from "./situation-route.ts";
import type { ExplorationWorlds } from "./worlds.ts";

export type HandOffNow = (
  id: string,
  asked?: { split?: boolean; planned?: boolean },
) => Promise<HandedOff>;

// What the kobold who talks with the team can have done: the prototype's
// copy to build in (start, variant, keep), what is done when its turn is over,
// and handing the exploration off.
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
    variant: async (id, prototype, way) =>
      done(await prototypes.variant(explorationIn(id), prototype, way)),
    keep: async (id, prototype, keep) =>
      done(await prototypes.keep(explorationIn(id), prototype, keep)),
    address: (id, prototype, address) =>
      done(addressSet(prototypes.mode, store(), id, prototype, address)),
    ...statesMakers(store, prototypes, options.onChange, situations),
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
      if (made?.kind === "prototype") prototypes.release(id, made.key);
    },
  };
}

// What the kobold does with a prototype's states: sets them, has the factory
// open them, switches its data, and hears what was wrong (states-held.ts).
function statesMakers(
  store: () => KobbleStore,
  prototypes: ExplorationPrototypes,
  onChange: () => void,
  situations: { worlds: ExplorationWorlds; keeper: PrototypeKeeper },
): Pick<Makers, "moments" | "check" | "situation" | "sentBack" | "stopped"> {
  return {
    moments: (id, prototype, asked) => {
      const planned = planNow(store(), id).includes(`## ${PLAN_PARTS.see}`);
      // A moment keeps the data the prototype shows as it is set.
      const now = prototypes.states.dataNow(id, prototype);
      const made = withMoments(
        store().board(id),
        prototype,
        asked,
        planned,
        now,
      );
      store().saveBoard(id, made);
      onChange();
    },
    check: (id, prototype) => prototypes.states.look(id, prototype),
    situation: async (id, prototype, situation) => {
      await switchSituation(
        { ...situations, prototypes },
        { id, key: () => prototype },
        situation,
      );
      onChange();
    },
    sentBack: (id) => prototypes.states.take(id),
    stopped: (id) => {
      prototypes.states.forget(id);
    },
  };
}
