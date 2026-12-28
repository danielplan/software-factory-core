// A quick question in a voice call (decision 0046): what the person said,
// read as a tap when it clearly picks an answer (or agrees), and the
// question as the kobold says it out loud, its answers short at the end.

import type { TFunction } from "i18next";

import type { ExplorationPage } from "@/api/client";
import {
  heardChoices,
  heardYes,
  spokenChoices,
} from "../../lib/voice/heard-choice.ts";

import { type Ask, pickedWords } from "./ask-words.ts";

type Said = ExplorationPage["talk"]["messages"][number];

// The question waiting for an answer: the newest one still open, also when
// the team asked something back and the kobold answered since.
export function openAsk(messages: Said[]): Ask | null {
  return messages.findLast((one) => one.ask && !one.ask.answered)?.ask ?? null;
}

// What was said as a tap: the answers picked and the words sent; null when
// it picks nothing clearly, so it goes as their own words.
export function voiceAnswer(
  ask: Ask,
  said: string,
  t: TFunction,
): { picked: string[]; text: string } | null {
  if (ask.kind === "ready")
    return heardYes(said)
      ? { picked: ["yes"], text: t("chat.ask.handItOff") }
      : null;
  // Older chats: nothing to answer any more.
  if (ask.kind !== "answers") return null;
  const labels = ask.chips.map((chip) => chip.label);
  const picked = heardChoices(said, labels, ask.several === true).map(
    (at) => labels[at] ?? "",
  );
  return picked.length > 0 ? { picked, text: pickedWords(ask, picked) } : null;
}

// The kobold's message as it is said: an open question's answers follow
// its words ("Fuel soon, Next refill or Something wrong?"), a statement to
// confirm is said with "Is this right?".
export function spokenWithAsk(said: Said, t: TFunction): Said {
  const ask = said.ask;
  // A sketch question is answered on the board, not by voice.
  if (!ask || ask.answered || ask.kind === "sketch") return said;
  const end = spokenAsk(ask, t);
  return { ...said, text: `${said.text}\n\n${end}` };
}

function spokenAsk(ask: Exclude<Ask, { kind: "sketch" }>, t: TFunction) {
  if (ask.kind === "ready")
    return `${ask.lines.join(" ")} ${t("chat.ask.handOffAsk")}`;
  if (ask.kind === "confirm") return ask.statement;
  if (ask.kind === "result") return ask.result.join(" ");
  return spokenChoices(
    ask.chips.map((chip) => chip.label),
    t("voice.or"),
  );
}
