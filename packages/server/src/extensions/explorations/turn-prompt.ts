// What Doodle is told with the team's words at each turn: what people did
// on the board since it last spoke, what Tinker and the Expert did in the
// chat, the prototypes Tinker is on now and those that do not start (with
// what their start printed), the board, the plan card, the
// concepts explained, where the goal stands, and how to answer.

import type { Exploration, KobbleStore } from "@software-factory/core";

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
  // The prototypes Tinker is on now, and those that do not start.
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
    ...explainedLine(store, id),
    ...goalLine(exploration.goal),
    "",
    "(Think it through first, as your guide says: what is really asked, what you checked, the ways and what breaks them, what is missing, where the exploration goes next. Then answer in at most 60 words, in short Markdown: what changed in a line, a short list when there is more than one point, then one question on its own line.)",
  ].join("\n");
}

// While the goal is open, a reminder to settle it before anything else;
// once agreed, to weigh what is asked against it.
function goalLine(goal: Exploration["goal"]): string[] {
  if (goal?.agreed)
    return [
      "(The goal is agreed: weigh what is asked and every option against it; when a request does not serve it, say so briefly with push_back and let them decide. Small changes need no goal questions.)",
    ];
  return [
    "(The goal is still open. Unless this is only a small change, settle it first, as your guide says: one short question about what should be better, for whom and how they would notice, before you read the product's code, draw or offer choices. Never write your guess as the goal.)",
  ];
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
