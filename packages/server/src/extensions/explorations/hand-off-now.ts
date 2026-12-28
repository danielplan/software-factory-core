// A hand-off as the button and the kobold run it: the spec taken from the
// plan card (or, without one, written), compared with the builder's last
// built cards, then the card made and the prototypes stopped. It runs
// quietly: the page shows no stages. Over the team's limit the card is
// Planned.

import {
  askOverMinutes,
  type Board,
  type KobbleStore,
} from "@software-factory/core";

import { logged } from "../../kobble/logged-store.ts";
import { playwrightPhotograph } from "../../kobble/usage-pictures.ts";
import { ownerCheck } from "../../cards/readiness.ts";
import { handOff } from "./actions.ts";
import { leaveToBolt } from "./expert-state.ts";
import { type HandOffs, recorded } from "./handing-off.ts";
import { type HandedOff, outcomeOf } from "./hand-off-result.ts";
import type { ExplorationPrototypes } from "./prototypes.ts";
import type { ExplorationsOptions } from "./routes.ts";
import { mocksSection } from "../../prototypes/mocks/for-build.ts";
import { planSpec } from "./card.ts";
import type { HandOffNow } from "./route-makers.ts";
import { type Pictured, pictureDrawings } from "./drawing-pictures.ts";
import { type SpecWriter, specWriter } from "./spec-writer.ts";
import { planNow } from "./plan-text.ts";
import { unmadeOf } from "./unmade.ts";

// The plan written while the team talked is the spec; an exploration with
// none gets it written from the whole conversation. The agreed drawings and
// the cards the plan shows go with it as pictures (drawing-pictures.ts).
export function cardWriter(
  store: KobbleStore,
  id: string,
  fallback: SpecWriter,
  draw: (board: Board, plan: string) => Promise<Pictured> = () =>
    Promise.resolve<Pictured>(new Map()),
): SpecWriter {
  return async (input) => {
    const plan = planNow(store, id);
    if (!plan) return fallback(input);
    const board = store.board(id);
    return planSpec(plan, store.card(id), board, await draw(board, plan));
  };
}

export function handOffRunner(
  handOffs: HandOffs,
  on: { prototypes: ExplorationPrototypes },
  options: ExplorationsOptions,
): HandOffNow {
  return (id, asked = {}) =>
    handOffs.run(id, async () => {
      const handed = await recorded(
        {
          store: options.store,
          id,
          split: asked.split === true,
          changed: options.onChange,
        },
        () => handedOffNow(on, options, id, asked),
        // On the Factory page before the chat says it is there.
        async (made) => {
          await options.placed?.(numbersOf(made)).catch(() => undefined);
          return outcomeOf(made);
        },
      );
      await on.prototypes.removeAll(id);
      return handed;
    });
}

const numbersOf = (handed: HandedOff): number[] =>
  handed.parts?.map((one) => one.number) ?? [handed.issue];

async function handedOffNow(
  on: { prototypes: ExplorationPrototypes },
  options: ExplorationsOptions,
  id: string,
  asked: { split?: boolean; planned?: boolean },
): Promise<HandedOff> {
  // What the team chose: as one card, split, or for later.
  logged(options.store(), id, () => [
    {
      event: "send-chosen",
      split: asked.split === true,
      planned: asked.planned === true,
    },
  ]);
  // First everything the prototypes hold is kept on their branches, and
  // only then is the hand-off written (decision 0091): what cannot be kept
  // stops it.
  await on.prototypes.keepAll(id);
  // What the Expert found and nobody settled goes with the plan.
  leaveToBolt(options.store(), id);
  const write = cardWriter(
    options.store(),
    id,
    specWriter({
      claude: options.claude,
      project: options.project,
      root: options.root,
      store: options.store,
    }),
    (board, plan) =>
      pictureDrawings({
        store: options.store(),
        root: options.root,
        exploration: id,
        board,
        plan,
        photograph: options.photograph ?? playwrightPhotograph,
      }),
  );
  return handOff(options.store(), id, options.cards, write, {
    testing: options.testing(),
    unmade: unmadeOf(options.project),
    mocks: (branch) => mocksSection(options.project, branch),
    ...(options.pastBuilds ? { past: options.pastBuilds } : {}),
    limit: askOverMinutes(options.root),
    split: asked.split === true,
    planned: asked.planned === true,
    ready: ownerCheck(options.claude, options.project),
  });
}
