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

import { playwrightPhotograph } from "../../kobble/usage-pictures.ts";
import { ownerCheck } from "../../cards/readiness.ts";
import { handOff } from "./actions.ts";
import type { HandOffs } from "./handing-off.ts";
import type { HandedOff } from "./hand-off-result.ts";
import type { ExplorationPrototypes } from "./prototypes.ts";
import type { ExplorationsOptions } from "./routes.ts";
import { cardSpec, hasCard } from "./card.ts";
import { cardUpdater } from "./card-update.ts";
import { type Pictured, pictureDrawings } from "./drawing-pictures.ts";
import { type SpecWriter, specWriter } from "./spec-writer.ts";
import { unmadeOf } from "./unmade.ts";

// The plan card the kobold wrote while the team talked is the spec; an
// exploration without one (from before the card) gets it written.
// The agreed drawings in HTML go with it as pictures (drawing-pictures.ts).
export function cardWriter(
  store: KobbleStore,
  id: string,
  fallback: SpecWriter,
  draw: (board: Board) => Promise<Pictured> = () =>
    Promise.resolve<Pictured>(new Map()),
): SpecWriter {
  return async (input) => {
    const card = store.card(id);
    if (!hasCard(card)) return fallback(input);
    const board = store.board(id);
    return cardSpec(card, board, await draw(board));
  };
}

// What every hand-off does before it writes anything: keeps the prototypes'
// changes, then rewrites the card (the card the explorer wrote while the
// team talked, which a turn may have left behind). An exploration with no
// card yet gets its spec written from the whole conversation at hand-off.
// What cannot be kept or written stops the hand-off.
export async function broughtUpToDate(
  id: string,
  on: {
    keep: (id: string) => Promise<void>;
    hasCard: (id: string) => boolean;
    rewrite: (id: string) => Promise<void>;
  },
): Promise<void> {
  await on.keep(id);
  if (on.hasCard(id)) await on.rewrite(id);
}

export function handOffRunner(
  handOffs: HandOffs,
  on: { prototypes: ExplorationPrototypes },
  options: ExplorationsOptions,
): (
  id: string,
  asked?: { split?: boolean; planned?: boolean },
) => Promise<HandedOff> {
  const updateCard = cardUpdater(options);
  return (id, asked = {}) =>
    handOffs.run(id, async () => {
      // First everything the prototypes hold is kept on their branches, then
      // Doodle writes the card from the whole conversation and the prototypes
      // as they are now, and only then is the hand-off written. Every time,
      // not only when something looks stale (decision 0091).
      await broughtUpToDate(id, {
        keep: (one) => on.prototypes.keepAll(one),
        hasCard: (one) => hasCard(options.store().card(one)),
        rewrite: updateCard,
      });
      const write = cardWriter(
        options.store(),
        id,
        specWriter({
          claude: options.claude,
          project: options.project,
          root: options.root,
          store: options.store,
        }),
        (board) => {
          const link = options.cards().pictureLink;
          return pictureDrawings({
            store: options.store(),
            exploration: id,
            board,
            photograph: options.photograph ?? playwrightPhotograph,
            ...(link ? { link } : {}),
          });
        },
      );
      const handed = await handOff(options.store(), id, options.cards, write, {
        testing: options.testing(),
        unmade: unmadeOf(options.project),
        ...(options.pastBuilds ? { past: options.pastBuilds } : {}),
        limit: askOverMinutes(options.root),
        split: asked.split === true,
        planned: asked.planned === true,
        ready: ownerCheck(options.claude, options.project),
      });
      await on.prototypes.removeAll(id);
      return handed;
    });
}
