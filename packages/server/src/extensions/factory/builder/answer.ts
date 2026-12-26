// What the build line goes on with after an agent's turn, from how its
// session ended (step-tools.ts). Only the word and a question are read.

import { pageText } from "./page-file.ts";
import { finishBlock } from "./finish-mark.ts";
import type { Answer } from "./line-tools.ts";
import { askMark } from "./protocol.ts";
import type { Ended } from "./step-tools.ts";

export const ALREADY_DONE = "already-done";

// A session that ended without a word: it goes on.
export const NO_WORD: Answer = { status: "continue", text: "" };

function asked(ended: Extract<Ended, { word: "ask" }>): Answer {
  const { ask, kobble } = ended;
  const words = [ask.question, ask.where].filter(Boolean).join("\n\n");
  const about = kobble
    ? finishBlock({
        result: "factory_problem",
        failed: ask.question,
        tried: "",
        instead: "",
        kobble,
      })
    : "";
  return {
    status: "blocked",
    text: [words, askMark(ask), about].filter(Boolean).join("\n\n"),
  };
}

export function answerOf(
  ended: Ended | null,
  copy: string,
  card: number,
): Answer {
  if (!ended) return NO_WORD;
  if (ended.word === "ask") return asked(ended);
  const page = () => pageText(copy, card);
  switch (ended.word) {
    case "nothing to do":
      return { status: ALREADY_DONE, text: page() };
    case "broken":
      return { status: "back", text: page(), word: ended.word };
    case "ready":
      return { status: "done", text: page() };
    default:
      return {
        status: "done",
        text: page(),
        word: ended.word,
        ...(ended.sentence ? { sentence: ended.sentence } : {}),
      };
  }
}
