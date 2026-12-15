// The stand-in board of Kobble's server as a product (packages/server's
// product.json, `standIns`): the demo project gets a board kept on this
// computer (the "This computer" add-on, the real one) with a few more cards in
// In progress, each paused for a different reason, so a flow behind a
// paused card (the build page's words, Carry on now) can be clicked
// through. Run by kobble-demo-server.mjs, with the folder of the environment
// (scripts/make-environment.ts: its board is on this computer already, its
// cards are the example's own), only when KOBBLE_STAND_IN_BOARD is set; never
// for the owner's own app.
//
// The cards are taken by another computer's builder, so this factory leaves
// them be and never starts a Claude session on them. Their pauses end a few
// hours from now (when the demo server starts), so they still wait when the
// page is opened.

import { join } from "node:path";

import { KobbleStore } from "@software-factory/core";

import { withBuilder } from "../packages/server/src/extensions/factory/builder/claim.ts";
import {
  markComment,
  notProvenMark,
  type Proof,
  proofMark,
  type PauseReason,
  pausedComment,
} from "../packages/server/src/extensions/factory/builder/protocol.ts";

const project = process.argv[2];
if (!project) throw new Error("Say the demo project's folder.");

const HOUR = 60 * 60 * 1000;
const NOW = Date.now();
const ago = (hours: number) => new Date(NOW - hours * HOUR).toISOString();
const ahead = (hours: number) => new Date(NOW + hours * HOUR);

const factory = join(project, "factory");

// One card in In progress that waits for its pause to end. `reason` none:
// a pause written before the reason was kept.
const WORDS: Record<PauseReason, string> = {
  "usage-limit":
    "Claude's usage limit is reached. The card carries on by itself when it resets.",
  "github-slow":
    "GitHub didn't answer in time. The card carries on by itself in a moment.",
  "github-limit":
    "GitHub's hourly limit is used up. The card carries on by itself when it resets.",
  "claude-unreachable":
    "Claude could not be reached. The card carries on by itself in a moment.",
};
const OTHER_COMPUTER = "the-other-computer";
const store = new KobbleStore(factory);
const cards: { title: string; reason: PauseReason | null; hours: number }[] = [
  {
    title: "Show the delivery date in the basket",
    reason: "usage-limit",
    hours: 3,
  },
  { title: "Let a shopper save a wish list", reason: "github-slow", hours: 1 },
  { title: "Round prices to the cent", reason: "github-limit", hours: 2 },
  { title: "Fix the stock count after a return", reason: null, hours: 3 },
  {
    title: "Send a mail when an order ships",
    reason: "claude-unreachable",
    hours: 0.2,
  },
];
cards.forEach((card, index) => {
  const number = index + 1;
  const person = "acme-owner";
  const said = (body: string, at: string) => ({ author: person, body, at });
  store.put("cards", {
    id: String(number),
    number,
    title: card.title,
    body: "A made-up card for trying the build page.",
    stage: "doing",
    labels: [],
    closed: false,
    onBoard: true,
    waitsFor: [],
    comments: [
      said(
        markComment(
          withBuilder("The builder started on this card.", OTHER_COMPUTER),
          "started",
        ),
        ago(5),
      ),
      said(
        pausedComment(
          card.reason
            ? WORDS[card.reason]
            : "The card waits and carries on by itself.",
          ahead(card.hours),
          card.reason ?? undefined,
        ),
        ago(0.2),
      ),
    ],
    at: ago(6),
  });
});

// Two cards in Review, to see what the feature check proved: one with a
// promise not proven (a yellow mark, Merge asks first), one with every
// promise proven (the proof list only).
const promise = (
  text: string,
  verdict: "proven" | "not-proven",
  why: string,
): Proof["promises"][number] => ({
  promise: text,
  verdict,
  why,
  screenshots: [],
});
const reviewed: { title: string; proof: Proof; unproven: string[] }[] = [
  {
    title: "Show the delivery date in the basket",
    proof: {
      promises: [
        promise(
          "The basket shows the delivery date next to each product.",
          "proven",
          "the date differs for the two shipping options.",
        ),
        promise(
          "Picking another shipping option shows a different date.",
          "not-proven",
          "the demo page never reads the shipping options, so no other date can show.",
        ),
      ],
    },
    unproven: [
      "Picking another shipping option shows a different date.: the demo page never reads the shipping options, so no other date can show.",
    ],
  },
  {
    title: "Round prices to the cent",
    proof: {
      promises: [
        promise(
          "A price of 4.999 shows as 5.00.",
          "proven",
          "seen in the basket.",
        ),
      ],
    },
    unproven: [],
  },
];
reviewed.forEach((card, index) => {
  // Numbers of their own, so the example's own cards stay.
  const number = 900 + index;
  const marks = [
    ...(card.unproven.length > 0 ? [notProvenMark(card.unproven)] : []),
    proofMark(card.proof),
  ].join("\n");
  store.put("cards", {
    id: String(number),
    number,
    title: card.title,
    body: "A made-up card for trying the review page.",
    stage: "review",
    labels: [],
    closed: false,
    onBoard: true,
    waitsFor: [],
    comments: [
      {
        author: "acme-owner",
        body: markComment(
          `Built, and every check passes.\n\n${marks}`,
          "review-ready",
        ),
        at: ago(1),
      },
    ],
    at: ago(8),
  });
});
