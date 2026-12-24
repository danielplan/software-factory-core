// Three stuck cards for the stand-in board (kobble-demo-board.ts): a long
// question with no ready answers, written as the check before To do writes
// it, and a card the board still keeps in In progress after the builder gave
// up on it, and one whose branch is open by hand in a folder of the owner's. The
// Factory page's Stuck box shows them all.

import type { KobbleStore } from "@software-factory/core";

import { type Cards, STUCK_LABEL } from "../packages/server/src/cards/cards.ts";
import { byHand } from "../packages/server/src/extensions/factory/builder/by-hand.ts";
import type { BoardCard } from "../packages/server/src/extensions/factory/builder/decide.ts";
import { holdForOwner } from "../packages/server/src/cards/readiness.ts";
import { markComment } from "../packages/server/src/extensions/factory/builder/protocol.ts";

const QUESTION =
  "Are the three proposed tests (a real order paid by bank transfer, a payment that is forced to fail, and a basket with named and unnamed pictures) how you want this card checked, or what should be changed, and who tries the bank transfer if it cannot be done on this computer?";

export async function seedStuck(
  store: KobbleStore,
  ago: (hours: number) => string,
): Promise<void> {
  let asked = "";
  await holdForOwner(
    {
      comment: async (_number: number, body: string) => {
        asked = body;
      },
      move: async () => {},
    } as unknown as Cards,
    910,
    QUESTION,
  );
  let held = "";
  await byHand(
    { number: 912 } as BoardCard,
    {
      build: async () => ({
        heldElsewhere: async () => "/home/acme/projects/shop",
      }),
    },
    {
      comment: async (_number: number, body: string) => {
        held = body;
      },
      move: async () => {},
    } as unknown as Cards,
  );
  const failed = markComment(
    "The build stopped: the payment service did not start.",
    "failed",
  );
  const put = (
    number: number,
    title: string,
    stage: "backlog" | "doing",
    body: string,
  ) => {
    store.put("cards", {
      id: String(number),
      number,
      title,
      body: "A made-up card for trying the Stuck box.",
      stage,
      labels: [STUCK_LABEL],
      closed: false,
      onBoard: true,
      waitsFor: [],
      comments: [{ author: "acme-owner", body, at: ago(2) }],
      at: ago(8),
    });
  };
  put(910, "Pay by bank transfer", "backlog", asked);
  put(911, "Show a receipt after paying", "doing", failed);
  put(912, "Show the order history", "backlog", held);
}
