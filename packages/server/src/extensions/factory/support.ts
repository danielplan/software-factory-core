// The Factory's plug into Sprocket: a card looked at, the team's agreed
// answer sent to the builder on a stuck one (card-look.ts), the board's
// buttons pressed for the team (support-board-buttons.ts), and a card set
// right where it is tracked when the board and the tracker disagree. The
// Factory is always installed.

import { z } from "zod";

import type { Cards } from "../../cards/cards.ts";
import { ASK, card, cardNumber } from "../../kobble/support-buttons.ts";
import { handOff, type SupportPlug } from "../../kobble/support-plug.ts";
import { Refused } from "../../refused.ts";
import type { SupportCards } from "./card-look.ts";
import { boardButtons } from "./support-board-buttons.ts";

const GUIDE = [
  "**Factory** (`/factory`): the board (Backlog, To do, In progress, Review, Done).",
  "The builder builds the cards in To do and opens a pull request once its checks pass; a card it gets stuck on waits at the top, under Stuck.",
  "When something seems stuck, find out first: `factory_health`, then `look_at_card`;",
  "explain in plain words what is built, what is not and why it stopped, and what you would do.",
  "Here you may use up to 120 words.\n\nYou can press the board's buttons for them:",
  "`pause_card`, `resume_card`, `back_to_todo`, `take_back_card`, `close_card`,",
  "`merge_card` (their yes in this chat is their Merge click), `resolve_conflict`, `stop_merge`, `ask_for_change`,",
  "`set_card_type`, `read_board_again`, `switch_builder`; and `answer_card` on a stuck one.",
  "When the board and where the card is tracked disagree (a card in a column the builder does not hold it in, a stuck mark left on a card that is not stuck),",
  "`move_card`, `clear_stuck_mark` and `comment_on_card` set it right; prefer a button when one fits.",
].join(" ");

const stages = z.enum(["backlog", "todo", "review", "done"]);

export function factoryPlug(
  cards: SupportCards,
  board: () => Cards,
): SupportPlug {
  return {
    extension: "factory",
    pages: ["factory"],
    guide: GUIDE,
    handOffs: [
      handOff({
        name: "look_at_card",
        description:
          "A card on the Factory board: its text, column, conversation, and what the builder did on its branch (commits, changed files, run file). Read only.",
        input: { number: cardNumber },
        run: async ({ number }) => ({ said: await cards.look(number) }),
      }),
      handOff({
        name: "answer_card",
        description:
          "Sends the team's answer or hint to the builder on a stuck card and hands the card back to it (To do), as Send on the Factory page does. Only once the team agreed to the exact words you said back.",
        input: {
          number: cardNumber,
          text: z
            .string()
            .min(1)
            .describe(
              "The answer as the builder reads it on the card, in the team's words.",
            ),
        },
        run: async ({ number, text }) => ({
          said: await cards.answer(number, text),
          to: "/factory",
        }),
      }),
      ...tidying(board),
    ],
    buttons: boardButtons(board),
  };
}

// Setting a card right where it is tracked, when no button fits.
function tidying(board: () => Cards) {
  return [
    handOff({
      name: "move_card",
      description: `Moves a card to another column where it is tracked, when the board shows it in the wrong one. Prefer back_to_todo or close_card when they fit.${ASK}`,
      input: { number: cardNumber, to: stages },
      run: async ({ number, to }) => {
        await board().move(number, to);
        return { said: `Moved ${card(number)} to ${to}.`, to: "/factory" };
      },
    }),
    handOff({
      name: "clear_stuck_mark",
      description: `Takes the stuck mark off a card the builder is not stuck on any more.${ASK}`,
      input: { number: cardNumber },
      run: async ({ number }) => {
        const { markStuck } = board();
        if (!markStuck) throw new Refused("This board keeps no stuck mark.");
        await markStuck(number, false);
        return { said: `${card(number)} is no longer marked stuck.` };
      },
    }),
    handOff({
      name: "comment_on_card",
      description: `Writes a comment on a card where it is tracked, in the team's words; the builder reads it when it next takes the card.${ASK}`,
      input: { number: cardNumber, text: z.string().min(1) },
      run: async ({ number, text }) => {
        await board().comment(number, text);
        return { said: `Commented on ${card(number)}.` };
      },
    }),
  ];
}
