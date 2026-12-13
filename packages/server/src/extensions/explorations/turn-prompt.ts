// What Doodle is told with the team's words at each turn: what people did
// on the board since it last spoke, what its own builds and the Expert did
// in the chat, the prototypes it builds now and those that do not start (with
// what their start printed), the board, the plan card and the concepts
// explained, and how to answer.

import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { KobbleStore } from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";

import { explorationOf } from "./actions.ts";
import { boardText } from "./board-things.ts";
import { cardText } from "./card.ts";
import { explainedLine } from "./concepts.ts";
import { makingNow, notStartingNow } from "./making-words.ts";

export function turnPrompt(
  store: KobbleStore,
  id: string,
  said: string,
  since: { did: string[]; tinker: string[]; expert: string[] },
  // The prototypes Doodle builds now, and those that do not start.
  prototypes: string[] | { making: string[]; notStarting: string[] },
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
    // Its own builds: each line says "you …" already.
    ...sinceLines(tinker, ""),
    ...sinceLines(expert, ""),
    ...makingNow(making),
    ...notStartingNow(notStarting),
    "",
    "(The board now:",
    boardText(exploration, store.board(id)),
    ...(heard.length > 0 ? ["What we heard:", ...heard] : []),
    ")",
    `(${cardText(store.card(id))})`,
    ...explainedLine(store, id),
    "",
    "(Think it through first, as your guide says: what is really asked, what you checked, the ways and what breaks them, what is missing, where the exploration goes next. Then draw on the board, and answer in one or two short sentences, at most 40 words, the key words in bold: no list, no summary of what is on the board or what is open. A question goes in the question box (ask), never in your words.)",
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

// Doodle's guides, read at every turn: the coach's own and how it shows what
// the team will get.
export function doodleGuides(): string {
  return ["exploration-coach.md", "sketches.md", "show-what-you-get.md"]
    .map((file) => readFileSync(join(guidesFolder, file), "utf8"))
    .join("\n\n");
}
