// The stuck cards of the stand-in board (kobble-demo-board.ts), one of each
// kind the bar above the board shows: a long question with no ready answers,
// written as the check before To do writes it; a card the board still keeps in
// In progress after the builder gave up on it; one whose branch is open by hand
// in a folder of the owner's; a decision and a key with ready answers; and one
// that used its sessions up.

import type { KobbleStore } from "@software-factory/core";

import { type Cards, STUCK_LABEL } from "../packages/server/src/cards/cards.ts";
import { byHand } from "../packages/server/src/extensions/factory/builder/by-hand.ts";
import type { BoardCard } from "../packages/server/src/extensions/factory/builder/decide.ts";
import { holdForOwner } from "../packages/server/src/cards/readiness.ts";
import {
  askMark,
  markComment,
} from "../packages/server/src/extensions/factory/builder/protocol.ts";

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
  const asks = (kind: "decide" | "need", question: string, why: string) =>
    markComment(
      `${question}\n\n${askMark({
        about: "",
        where: why,
        question,
        answers: [
          {
            key: "A",
            answer: kind === "need" ? "I added the key" : "By bank transfer",
            means: "Bolt goes on with it.",
          },
          {
            key: "B",
            answer: kind === "need" ? "Leave it out for now" : "By card only",
            means: "The page says it comes later.",
          },
        ],
        suggested: "A",
        kind,
        more: "The shop takes cards today. Bank transfer needs a note on the order until the money is there, and somebody to check it once a day.",
      })}`,
      "blocked",
    );
  const spent = markComment(
    "The builder worked 5 sessions in a row and is still not finished.",
    "out-of-sessions",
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
  put(
    913,
    "Send the receipt by email",
    "backlog",
    asks(
      "need",
      "Can you add the key of the mail service?",
      "Without it no email leaves the shop. Everything else is built.",
    ),
  );
  put(
    914,
    "Let people pay later",
    "backlog",
    asks(
      "decide",
      "Which ways of paying should the shop offer?",
      "Each one adds a step to the basket.",
    ),
  );
  put(915, "Search the order history by product name", "backlog", spent);
}
