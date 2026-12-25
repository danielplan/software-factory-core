// The Factory page's buttons Sprocket may press for the team: the same
// routes the page calls (card-control-routes.ts, factory-card.ts,
// merge-routes.ts, the builder's switch), so the same checks hold, such as
// Take it back refusing a copy with uncommitted work (decision 0073).

import { z } from "zod";

import type { Cards } from "../../cards/cards.ts";
import { button, card, cardNumber } from "../../kobble/support-buttons.ts";
import { detailOf } from "../../kobble/support-shown.ts";

const why = z
  .enum(["done", "not-needed"])
  .describe("done: already done (completed); not-needed: not planned.");

const merged = (answer: unknown) =>
  typeof answer === "object" && answer !== null && "merged" in answer;

// The card a merge or Resolve waits for, if any.
const after = (answer: unknown) => {
  const found = (answer as { after?: unknown } | null)?.after;
  return typeof found === "number" ? found : null;
};

// A card's title where it is tracked, for the card Sprocket shows; none when
// it cannot be read (the press worked, so no card is lost for it).
async function titleOf(board: () => Cards, number: number): Promise<string> {
  try {
    return detailOf((await board().show(number)).title);
  } catch {
    return "";
  }
}

// Pause shows a card, so it names the card; the others need no board.
const pauseCard = (board: () => Cards) =>
  button({
    name: "pause_card",
    description:
      "Stops the builder on a card at its next safe point; the card waits in Building with its branch (Pause).",
    route: "POST /api/work/pause",
    input: { number: cardNumber },
    asks: false,
    did: (_a, { number }) => `Pausing ${card(number)}.`,
    to: "/factory",
    shown: async (_a, { number }) => ({
      kind: "paused",
      number,
      detail: await titleOf(board, number),
    }),
  });

const OTHER_BUTTONS = [
  button({
    name: "resume_card",
    description: "The builder carries on with a paused card (Resume).",
    route: "POST /api/work/resume",
    input: { number: cardNumber },
    asks: false,
    did: (_a, { number }) => `${card(number)} goes on.`,
    to: "/factory",
  }),
  button({
    name: "back_to_todo",
    description:
      "Puts a building or stuck card back in line in To do (Back to To do); its branch stays.",
    route: "POST /api/work/back-to-todo",
    input: { number: cardNumber },
    asks: true,
    did: (_a, { number }) => `${card(number)} is back in To do.`,
    to: "/factory",
  }),
  button({
    name: "take_back_card",
    description:
      "Takes a card back from a copy opened by hand outside the factory, when that copy has nothing uncommitted, and puts it in To do (Take it back).",
    route: "POST /api/work/take-back",
    input: { number: cardNumber },
    asks: true,
    did: (_a, { number }) => `Took ${card(number)} back; it is in To do.`,
    to: "/factory",
  }),
  button({
    name: "close_card",
    description:
      "Closes a card where it is tracked and moves it to Done, as already done or not needed (Close card).",
    route: "POST /api/work/close",
    input: { number: cardNumber, why },
    asks: true,
    did: (_a, args) =>
      `Closed ${card(args.number)} as ${args.why === "done" ? "already done" : "not needed"}.`,
    to: "/factory",
  }),
  button({
    name: "merge_card",
    description:
      "Merges a card's pull request into main (Merge). " +
      "When main moved on or it clashes, main is brought in, the clash settled, all tests run and it merges, on the spot. " +
      "Their yes here is their Merge click. " +
      "A card with something not proven (its card in Review says so) is refused with the lines: " +
      "tell the team what was not proven, and only when they say to merge it anyway, press again with `anyway`.",
    route: "POST /api/kobble/factory/merge",
    input: {
      number: cardNumber,
      anyway: z
        .boolean()
        .optional()
        .describe(
          "Only after the team heard what was not proven and said to merge it anyway.",
        ),
    },
    asks: true,
    did: (answer, { number }) => {
      if (merged(answer)) return `Merged ${card(number)}.`;
      const behind = after(answer);
      return behind
        ? `${card(number)} merges after ${card(behind)}.`
        : `${card(number)} is being merged: main brought in, all tests, then it merges.`;
    },
    to: "/factory",
  }),
  button({
    name: "resolve_conflict",
    description:
      "Brings the newest main into a card in Review, settles a clash and runs all tests, without merging, on the spot (Resolve), for a team that wants to try it first.",
    route: "POST /api/kobble/factory/resolve",
    input: { number: cardNumber },
    asks: true,
    did: (_a, { number }) => `Bringing main into ${card(number)} now.`,
    to: "/factory",
  }),
  button({
    name: "stop_merge",
    description:
      "Stops a merge or Resolve on a card before it merges (Stop); what was settled so far is kept.",
    route: "POST /api/kobble/factory/merge/stop",
    input: { number: cardNumber },
    asks: false,
    did: (_a, { number }) => `Stopping the merge of ${card(number)}.`,
    to: "/factory",
  }),
  button({
    name: "ask_for_change",
    description:
      "Asks the builder for a change on a card in Review, in the team's words; it updates the same pull request (Ask for a change).",
    route: "POST /api/kobble/factory/change",
    input: { number: cardNumber, text: z.string().min(1) },
    asks: true,
    did: (_a, { number }) => `Asked for the change on ${card(number)}.`,
    to: "/factory",
  }),
  button({
    name: "set_card_type",
    description: "Says what kind of work a card is.",
    route: "POST /api/kobble/factory/type",
    input: {
      number: cardNumber,
      type: z.enum(["bug", "feature", "improvement", "none"]),
    },
    asks: false,
    did: (_a, { number, type }) => `${card(number)} is now: ${type}.`,
  }),
  button({
    name: "read_board_again",
    description:
      "Reads the board again from where it is tracked (Read it again).",
    route: "POST /api/work/refresh",
    asks: false,
    did: () => "Read the board again.",
  }),
  button({
    name: "switch_builder",
    description:
      "Turns the builder on or off: whether it takes cards from To do.",
    route: "POST /api/builder",
    input: { on: z.boolean() },
    asks: false,
    did: (_a, { on }) =>
      on ? "The builder takes cards again." : "The builder takes no new card.",
  }),
];

export const boardButtons = (board: () => Cards) => [
  pauseCard(board),
  ...OTHER_BUTTONS,
];
