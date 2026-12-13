// What Doodle is told with the team's words at each turn: what people did
// on the board since it last spoke, what Tinker and the Expert did in the
// chat, the prototypes Tinker is on now and those that do not start (with
// what their start printed), the board, the plan card and the concepts
// explained, and how to answer.

import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { KobbleStore } from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";

import { explorationOf } from "./actions.ts";
import { boardText } from "./board-things.ts";
import { cardText } from "./card.ts";
import { makingNow, notStartingNow } from "./making-words.ts";

export function turnPrompt(
  store: KobbleStore,
  id: string,
  said: string,
  since: { did: string[]; tinker: string[]; expert: string[] },
  // The prototypes Tinker is on now, and those that do not start.
  prototypes: string[] | { making: string[]; notStarting: string[] },
  // The language the message was spoken in, when it was said out loud.
  spokenIn?: string,
): string {
  const { making, notStarting } = Array.isArray(prototypes)
    ? { making: prototypes, notStarting: [] }
    : prototypes;
  const exploration = explorationOf(store, id);
  const heard = exploration.heard.map((one) => `- ${one.text}`);
  const { did, tinker, expert } = since;
  return [
    said,
    ...sinceLines(did, "they "),
    ...sinceLines(tinker, "Tinker "),
    ...sinceLines(expert, ""),
    ...makingNow(making),
    ...notStartingNow(notStarting),
    "",
    "(The board now:",
    boardText(exploration, store.board(id)),
    ...(heard.length > 0 ? ["What we heard:", ...heard] : []),
    ")",
    `(${cardText(store.card(id))})`,
    "",
    "(Think it through as your guide says, update the board and the plan, then answer in a line or two; a question goes in the question box.)",
    ...(spokenIn ? ["", VOICE_RULES] : []),
  ].join("\n");
}

function sinceLines(words: string[], who: string): string[] {
  return words.length > 0
    ? ["", `(Since you last spoke, ${who}${words.join("; ")}.)`]
    : [];
}

// It reads the product, and the web for what the product cannot tell it
// (prices, services, rules, how others solve it).
export const RIGHTS = {
  readOnly: true,
  tools: ["Read", "Grep", "Glob", "WebSearch", "WebFetch"],
  deny: ["Read(**/.env*)"],
};

// What Doodle is told when the team's words were spoken: its answer is read
// out loud as it writes. Only then, never in the standing guide.
export const VOICE_RULES = [
  "(The team talked: their words end with “(Said out loud …)”, and your answer is read out loud as you write it, from its first sentence.",
  "- Answer in the language of their last words, in one or two short sentences (about 30 words at most): what you understood or decided, and one question. The board shows the rest: do not describe what you draw.",
  "- Speak first, then draw, then ask: your first sentence comes before any tool, your one question after the last tool, never the question twice. Before you read code, say one short sentence (“One moment, I'll check how orders are kept.”).",
  "- Write for the ear: no lists, tables, headings, file names or links; say choices one after the other, with your recommendation. Speak of the board as a sheet on the table between you.",
  "- A speech model wrote their words down: expect missing punctuation and the odd misheard word, read for the meaning, ask when something important is unclear.",
  "- They can stop your voice by saying “stop”; anything else they say while you speak is not heard, so keep answers short.",
  "When they attach things from the board, their words end with “(They attached, from the board: …)”: those are the things they mean.)",
].join("\n");

// Doodle's guide, read at every turn.
export function doodleGuides(): string {
  return readFileSync(join(guidesFolder, "exploration-coach.md"), "utf8");
}
