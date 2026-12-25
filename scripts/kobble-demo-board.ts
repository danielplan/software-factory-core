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
  answerMark,
  learnedMark,
  markComment,
  notCheckedMark,
  notProvenMark,
  type Proof,
  proofMark,
  type ReviewAnswer,
  type PauseReason,
  pausedComment,
} from "../packages/server/src/extensions/factory/builder/protocol.ts";
import { seedStuck } from "./kobble-demo-stuck.ts";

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
  "disk-full":
    "There is not enough room on the disk. The card carries on by itself once there is room.",
  "folder-busy":
    "A program still runs in the card's old folder. The card carries on by itself once it is closed.",
  "tool-missing":
    "git cannot be run: accept Apple's licence. The card carries on by itself once it works.",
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
  { title: "Offer gift wrapping", reason: "tool-missing", hours: 0.1 },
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

// Cards in Review, to see what the feature check proved: one with a single
// promise not seen of ten, one with three of six (long words that wrap),
// one with every promise proven (the proof list only), and one with no
// feature check, whose mark is the builder's own list. Cards from before the
// answers have none written, so theirs is worked out from the proof; the
// next three carry the check's own answer (safe to merge, check it again,
// something is broken), and the last has every promise proven and a list of
// what was not checked.
const promise = (
  text: string,
  verdict: "proven" | "not-proven",
  why: string,
  seen: { short?: string; tryIt?: string } = {},
): Proof["promises"][number] => ({
  promise: text,
  verdict,
  why,
  short: seen.short ?? "",
  tryIt: seen.tryIt ?? "",
  screenshots: [],
});
const proven = (text: string) => promise(text, "proven", "seen in the basket.");
const reviewed: {
  title: string;
  proof: Proof | null;
  builder: string[];
  notChecked?: string[];
  answer?: ReviewAnswer;
  // The design rules the run learned, as the card says them.
  learned?: string[];
}[] = [
  {
    title: "Show the delivery date in the basket",
    proof: {
      promises: [
        ...Array.from({ length: 9 }, (_, at) =>
          proven(`Delivery promise ${String(at + 1)} shows in the basket.`),
        ),
        promise(
          "Picking another shipping option shows a different date.",
          "not-proven",
          "the demo page never reads the shipping options.",
          {
            short: "The basket with a real shipping option picked",
            tryIt:
              "Open the basket, pick Express under Shipping, and read the date under each product.",
          },
        ),
      ],
    },
    builder: [],
  },
  {
    title: "Let a shopper save a wish list that follows them to another device",
    proof: {
      promises: [
        promise(
          "A shopper can add a product to their wish list from the product page.",
          "proven",
          "seen on the product page.",
        ),
        promise(
          "The wish list is still there after signing in on another device, even when the shopper has been away for a month.",
          "not-proven",
          "needs two real devices and a month of waiting, so only the code was read.",
          {
            short:
              "The wish list on a second device a month after it was last changed, with a shopper who signed in on both",
            tryIt:
              "Save a product on one phone, sign in on another and open Wish list.",
          },
        ),
        promise(
          "Removing a product from the wish list on one device removes it on the other.",
          "not-proven",
          "the demo has one device only.",
          { short: "A product removed on one device and gone on the other" },
        ),
        promise(
          "The wish list says how many products it holds.",
          "proven",
          "seen: 3 products.",
        ),
        promise(
          "A shopper who is not signed in is asked to sign in first.",
          "not-proven",
          "the demo has no sign-in.",
          {
            short: "The sign-in a shopper meets when saving a product",
            tryIt: "Sign out, press the heart on a product.",
          },
        ),
        proven("The wish list fits a phone's width."),
      ],
    },
    builder: [],
  },
  {
    title: "Round prices to the cent",
    learned: ["a price always shows two decimals"],
    proof: {
      promises: [
        promise(
          "A price of 4.999 shows as 5.00.",
          "proven",
          "seen in the basket.",
        ),
      ],
    },
    builder: [],
  },
  {
    title: "Fix the stock count after a return",
    proof: null,
    builder: [
      "The count after a return of two products at once, not tried: only one at a time was.",
      "The returns page on a phone, not opened in a browser.",
    ],
  },
  {
    title: "Show the shop's picture on a shared link",
    proof: {
      promises: [
        proven("The shop page names its picture."),
        promise(
          "The picture shows on the page a shared link opens.",
          "not-proven",
          "no link was shared for real here.",
          {
            short: "The picture on a shared link's page",
            tryIt: "Share the shop's link in a chat and look at its preview.",
          },
        ),
      ],
    },
    builder: [],
    answer: {
      kind: "safe",
      say: "Nobody has seen the picture on a shared link yet. If it fails, the picture is missing there and nothing else breaks. Look at it after your next share.",
      tryReal: "",
      tried: false,
    },
  },
  {
    title: "Stop orders that look like a mistake",
    proof: {
      promises: [
        proven("An order of one product goes through."),
        promise(
          "A good order is never stopped, and a doubled one is.",
          "not-proven",
          "only prepared answers were used, though the demo can run a real builder.",
          {
            short: "Orders stopped by a real check",
            tryIt: "Place an order, then the same order again at once.",
          },
        ),
      ],
    },
    builder: [],
    answer: {
      kind: "check-again",
      say: "It was never tried with a real check. If it is wrong, good orders could be stopped by mistake.",
      tryReal:
        "Place a good order and a doubled one with the real check, and look at which are stopped.",
      tried: false,
    },
  },
  {
    title: "Keep a basket after signing out",
    proof: {
      promises: [
        proven("A basket is still there after signing in again."),
        promise(
          "A second basket on another device is not lost.",
          "not-proven",
          "the second basket is emptied.",
          {
            short: "A basket on a second device",
            tryIt: "Fill a basket on two devices, sign in on both.",
          },
        ),
      ],
    },
    builder: [],
    answer: {
      kind: "broken",
      say: "A shopper's second basket is emptied when they sign in. If it is merged anyway, shoppers lose what they put aside.",
      tryReal: "",
      tried: false,
    },
  },
  {
    title: "Show the opening hours on the shop page",
    learned: [
      "a card carries one label, its type",
      "a day that is closed says so in words, never with an empty line or a dash that a person could read as missing information",
    ],
    proof: {
      promises: [
        proven("The shop page shows today's opening hours."),
        proven("A day the shop is closed says so."),
      ],
    },
    builder: [],
    notChecked: [
      "Safari and Firefox.",
      "The shop page in French and Spanish, with the long names of the days.",
    ],
  },
];
// Bugs that went to the factory by themselves carry their labels, in Review
// and in Done; the second came back after a fix.
const FIX_LABELS = [["auto-fix"], ["auto-fix", "recurring"]];
store.put("cards", {
  id: "899",
  number: 899,
  title: "The basket total is off by one cent",
  body: "A made-up bug that went to the factory by itself.",
  stage: "done",
  labels: ["type: bug", "auto-fix"],
  closed: true,
  onBoard: true,
  waitsFor: [],
  comments: [],
  at: ago(9),
});
reviewed.forEach((card, index) => {
  // Numbers of their own, so the example's own cards stay.
  const number = 900 + index;
  const marks = [
    ...(card.builder.length > 0 ? [notProvenMark(card.builder)] : []),
    ...(card.notChecked ? [notCheckedMark(card.notChecked)] : []),
    ...(card.learned ? [learnedMark(card.learned)] : []),
    ...(card.proof ? [proofMark(card.proof)] : []),
    ...(card.answer ? [answerMark(card.answer)] : []),
  ].join("\n");
  store.put("cards", {
    id: String(number),
    number,
    title: card.title,
    body: "A made-up card for trying the review page.",
    stage: "review",
    labels: FIX_LABELS[index] ?? [],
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

await seedStuck(store, ago);
