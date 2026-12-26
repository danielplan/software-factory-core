// Sprocket's way to send what is wrong with Kobble itself to Kobble's own
// repository, through the feedback board (feedback/report.ts), never as a
// signal: signals are about the product the team builds. It sends on its own
// when it finds something wrong while helping, and when the person asks,
// following the team's choice of whether Kobble's problems go by themselves
// (the switch in Settings › Advanced, Looking back, read through its route):
// switched off, it asks first, and sends once they said yes.

import { z } from "zod";

import { KINDS } from "../feedback/board.ts";
import type { Reported } from "../feedback/report.ts";
import type { Press } from "./support-buttons.ts";
import { type HandOff, handOff } from "./support-plug.ts";

// Whether Kobble's problems go to its board by themselves: only when the
// switch is on; an answer that does not come counts as off.
async function sendsByItself(press: Press): Promise<boolean> {
  const view = (await press("GET /api/kobble/looking-back").catch(
    () => null,
  )) as { sendToKobble?: unknown } | null;
  return view?.sendToKobble === true;
}

function saidOf(done: Reported): string {
  const out = done.takenOut
    ? " Something of theirs was taken out of the words, as the board is public."
    : "";
  if (done.thumbed)
    return `It is already on the board as #${String(done.number)} (“${done.title}”): you gave it a 👍 instead of a second post. ${done.url}.${out} Say it in one line, with the link.`;
  return `Sent to Kobble as #${String(done.number)}: ${done.url}.${out} Say it in one line, with the link.`;
}

export function sendToKobble(press: Press): HandOff {
  return handOff({
    name: "send_to_kobble",
    description: [
      "Sends a problem with Kobble itself to Kobble's own repository, where its makers read it (a post on the feedback board).",
      "Only for Kobble: a step that fails or passes when it should not, a page or button that does the wrong thing, a guide that leads an agent astray, a wish for Kobble.",
      "A problem with the product the team builds is a signal, never this.",
      "The board is public: write only what Kobble did and what was expected, in general words, with no names of the company, its products, customers or people, no product data, no keys or passwords, no code, no paths.",
      "Send it on your own when you find such a problem while helping, and say so in one line with the link; also when they ask.",
      "A post that says the same already there gets a 👍 instead of a second post.",
      "Where the team switched sending off, ask first: say back what you would send, and call again with asked true once they said yes.",
    ].join(" "),
    input: {
      kind: z
        .enum(KINDS)
        .describe(
          "bug: Kobble does something wrong; wish: it lacks something.",
        ),
      title: z
        .string()
        .min(1)
        .describe("What went wrong, in a line, in general words."),
      what: z
        .string()
        .min(1)
        .describe("What Kobble did: the step, page or guide, and what it did."),
      expected: z
        .string()
        .default("")
        .describe("What it should have done instead."),
      asked: z
        .boolean()
        .describe(
          "True when the person asked you to send it, or said yes to your asking; false when you send it on your own.",
        ),
    },
    run: async (args) => {
      if (!args.asked && !(await sendsByItself(press)))
        return {
          said: "Sending to Kobble by itself is switched off (Settings, Looking back), so nothing was sent. Say back to the person what you would send, and call again with asked true once they said yes.",
        };
      const done = (await press("POST /api/feedback/report", {
        kind: args.kind,
        title: args.title,
        what: args.what,
        expected: args.expected,
      })) as Reported;
      return { said: saidOf(done) };
    },
  });
}
