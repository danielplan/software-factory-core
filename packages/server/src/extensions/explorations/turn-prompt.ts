// What Doodle is told with the team's words at each turn: what people did
// on the board since it last spoke, what Tinker and the Expert did in the
// chat, the prototypes Tinker is on now, the board, the plan card and the
// concepts explained, and how to answer.

import type { KobbleStore } from "@software-factory/core";

import { explorationOf } from "./actions.ts";
import { boardText } from "./board-things.ts";
import { cardText } from "./card.ts";
import { explainedLine } from "./concepts.ts";
import { makingNow } from "./making-words.ts";

export function turnPrompt(
  store: KobbleStore,
  id: string,
  said: string,
  since: { did: string[]; tinker: string[]; expert: string[] },
  making: string[],
): string {
  const exploration = explorationOf(store, id);
  const heard = exploration.heard.map((one) => `- ${one.text}`);
  const { did, tinker, expert } = since;
  return [
    said,
    ...sinceLines(did, "they "),
    ...sinceLines(tinker, "Tinker "),
    ...sinceLines(expert, ""),
    ...makingNow(making),
    "",
    "(The board now:",
    boardText(exploration, store.board(id)),
    ...(heard.length > 0 ? ["What we heard:", ...heard] : []),
    ")",
    `(${cardText(store.card(id))})`,
    ...explainedLine(store, id),
    "",
    "(Think it through first, as your guide says: what is really asked, what you checked, the ways and what breaks them, what is missing, where the exploration goes next. Then answer in at most 60 words, in short Markdown: what changed in a line, a short list when there is more than one point, then one question on its own line.)",
  ].join("\n");
}

function sinceLines(words: string[], who: string): string[] {
  return words.length > 0
    ? ["", `(Since you last spoke, ${who}${words.join("; ")}.)`]
    : [];
}
