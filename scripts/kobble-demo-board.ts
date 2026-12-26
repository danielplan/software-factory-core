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
  type PauseReason,
  pausedComment,
} from "../packages/server/src/extensions/factory/builder/protocol.ts";
import { pageMark } from "../packages/server/src/extensions/factory/builder/review-note.ts";
import type { PageLine, Verdict } from "../packages/server/src/page-view.ts";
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
  "try-again":
    "Something went wrong on the way. The card is tried again by itself in a moment.",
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

// Cards in Review, each with the page whoever tried it wrote: one with a
// single line open of ten, one with three of six (long words that wrap), one
// with everything proven, one with nothing ticked, one that needs a person,
// and one that is broken.
const line = (ok: boolean, text: string, body = ""): PageLine => ({
  ok,
  text,
  body,
});
const reviewed: {
  title: string;
  intro: string;
  lines: PageLine[];
  word: Verdict;
  // With "needs you": what the person should decide.
  say?: string;
  // A phone app tried without a simulator: the longest of those words.
  browserOnly?: "setup";
}[] = [
  {
    title: "Show the delivery date in the basket",
    browserOnly: "setup",
    intro: "The basket now shows when each product arrives, under its name.",
    lines: [
      ...Array.from({ length: 9 }, (_, at) =>
        line(true, `Delivery promise ${String(at + 1)} shows in the basket.`),
      ),
      line(
        false,
        "Picking another shipping option shows a different date.",
        "The demo page never reads the shipping options.\n\nOpen the basket, pick Express under Shipping, and read the date under each product.",
      ),
    ],
    word: "needs you",
    say: "Decide whether the basket may show a date the shipping option can still change.",
  },
  {
    title: "Let a shopper save a wish list that follows them to another device",
    intro: "A shopper can keep products for later with the heart button.",
    lines: [
      line(true, "A shopper can add a product from the product page."),
      line(
        false,
        "The wish list is still there after signing in on another device, even when the shopper has been away for a month.",
        "Needs two real devices and a month of waiting, so only the code was read.",
      ),
      line(
        false,
        "Removing a product on one device removes it on the other.",
        "The demo has one device only.",
      ),
      line(true, "The wish list says how many products it holds."),
      line(
        false,
        "A shopper who is not signed in is asked to sign in first.",
        "The demo has no sign-in. Sign out and press the heart on a product.",
      ),
      line(true, "The wish list fits a phone's width."),
    ],
    word: "needs you",
    say: "Look at the wish list on a second device: losing it would lose a shopper's saved products.",
  },
  {
    title: "Round prices to the cent",
    intro: "Prices always show two decimals.",
    lines: [
      line(true, "A price of 4.999 shows as 5.00.", "Seen in the basket."),
    ],
    word: "works",
  },
  {
    title: "Fix the stock count after a return",
    intro:
      "The count goes up by what was returned. Tried one return at a time; two at once were not tried.",
    lines: [],
    word: "works",
  },
  {
    title: "Show the shop's picture on a shared link",
    intro: "The shop page names its picture, so chats can show it.",
    lines: [
      line(true, "The shop page names its picture."),
      line(
        false,
        "The picture shows on the page a shared link opens.",
        "No link was shared for real here. Share the shop's link in a chat and look at its preview.",
      ),
    ],
    word: "works",
  },
  {
    title: "Keep a basket after signing out",
    intro: "A shopper's basket is kept with their account.",
    lines: [
      line(true, "A basket is still there after signing in again."),
      line(
        false,
        "A second basket on another device is not lost.",
        "It is emptied: fill a basket on two devices and sign in on both.",
      ),
    ],
    word: "broken",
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
  comments: [
    {
      author: "acme-owner",
      body: markComment(
        `Built, and every check passes. Merged.\n\n${pageMark({
          word: "works",
          page: {
            title: "The basket total is off by one cent",
            intro: "The total now adds up the rounded prices.",
            lines: [
              line(true, "The total matches the lines in the basket."),
              line(
                false,
                "It also matches with a discount code.",
                "The demo has no discount codes. Enter one in the basket and add up the lines.",
              ),
              line(
                false,
                "It matches in other currencies.",
                "The demo sells in one currency only.",
              ),
            ],
            after: "",
          },
        })}`,
        "merged",
      ),
      at: ago(2),
    },
  ],
  at: ago(9),
});
reviewed.forEach(({ title, intro, lines, word, say, browserOnly }, index) => {
  // Numbers of their own, so the example's own cards stay.
  const number = 900 + index;
  const page = {
    title,
    intro,
    lines,
    after: "",
    ...(browserOnly ? { browserOnly } : {}),
  };
  const open = lines.filter((one) => !one.ok).length;
  const note = [
    "Built, and every check passes.",
    open ? `${String(open)} of ${String(lines.length)} not proven.` : "",
    pageMark({ page, word, ...(say ? { say } : {}) }),
  ];
  store.put("cards", {
    id: String(number),
    number,
    title,
    body: "A made-up card for trying the review page.",
    stage: "review",
    labels: FIX_LABELS[index] ?? [],
    closed: false,
    onBoard: true,
    waitsFor: [],
    comments: [
      {
        author: "acme-owner",
        body: markComment(note.filter(Boolean).join("\n\n"), "review-ready"),
        at: ago(1),
      },
    ],
    at: ago(8),
  });
});

await seedStuck(store, ago);
