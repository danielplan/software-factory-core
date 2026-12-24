// The cards' folders of a project whose factory is closed (the hub looks
// after them, app/hub/tidy-projects.ts), by the factory's own rules: idle
// ones give their packages back, and what belongs to a card the board says
// is merged or closed goes. Without the board to say so, nothing goes.

import { join } from "node:path";

import {
  computerName,
  FACTORY_FOLDER,
  Workspace,
} from "@software-factory/core";

import { baseBranchOf } from "../../../base-branch.ts";
import { cardsFor, type TaskBoards } from "../../../cards/cards-for.ts";
import { CardCopies } from "./card-copies.ts";
import { builderIdIn } from "./claim.ts";
import { numbersWithFolders } from "./finished-cards.ts";
import { copiesFolder } from "./work-for.ts";

export type ClosedProject = {
  project: string;
  boards: TaskBoards;
  say?: (line: string) => void;
  now?: () => number;
  inUse?: () => Promise<string[]>;
};

export async function tidyClosedCardFolders(on: ClosedProject): Promise<void> {
  const copies = copiesFolder(on.project);
  if (numbersWithFolders(on.project, copies).size === 0) return;
  const root = join(on.project, FACTORY_FOLDER);
  const board = cardsFor(root, on.boards);
  const cardCopies = new CardCopies({
    project: on.project,
    copies,
    by: () => ({ builder: builderIdIn(copies), computer: computerName(root) }),
    copyOf: async (name) =>
      new Workspace(
        {
          source: on.project,
          workspaces: copies,
          baseBranch: await baseBranchOf(on.project),
        },
        name,
      ),
    ...(on.say ? { say: on.say } : {}),
    ...(on.now ? { now: on.now } : {}),
    ...(on.inUse ? { inUse: on.inUse } : {}),
    ...("problem" in board
      ? {}
      : {
          closed: async (n: number) => (await board.cards.show(n)).closed,
        }),
  });
  await cardCopies.emptyIdle(new Set());
  if ("problem" in board) return;
  const cards = await board.cards.list().catch(() => null);
  if (cards) await cardCopies.clearFinished(cards, new Set());
}
