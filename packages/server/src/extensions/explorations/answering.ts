// How a question is answered (decisions 0029, 0110): a tap, checked and shown
// on the board too, or the team's own words, which fold it once Doodle asks
// another or says they answered it (asks.ts).

import { type Ask, isQuestion, type KobbleStore } from "@software-factory/core";

import type { CoachMessage } from "../../api.ts";
import type { Talk } from "../../coach/talk.ts";
import { logged } from "../../kobble/logged-store.ts";
import { askAnsweredEvent } from "../../kobble/usage-log.ts";
import { Refused } from "../../refused.ts";
import { OWN_WORDS, setFinding } from "./expert-state.ts";
import { settledInWords, tapped } from "./question-board.ts";

type Chat = { store: KobbleStore; talk: Talk; exploration: string };

const messagesOf = (talk: Talk) => [...talk.messages, ...talk.after];

// The question that waits for the team in the chat, if there is one.
export function openQuestion(talk: Talk): Ask | undefined {
  return messagesOf(talk)
    .map((one) => one.ask)
    .findLast((ask) => ask && isQuestion(ask) && !ask.answered);
}

// The last question that names a thing of the board, if one does.
export function questionShowing(talk: Talk, thing: string): Ask | undefined {
  return messagesOf(talk)
    .map((one) => one.ask)
    .findLast((ask) => ask && isQuestion(ask) && ask.shows?.includes(thing));
}

// Let Bolt decide, under a question of the Expert's: not one of the answers.
export function leftToBolt(on: Chat, id: string): void {
  const ask = messagesOf(on.talk)
    .flatMap((one) => (one.ask ? [one.ask] : []))
    .find((one) => one.id === id);
  if (ask?.kind !== "answers" || !ask.expert)
    throw new Refused("There is no such question in this chat.");
  if (ask.answered) throw new Refused("This question was answered already.");
  answered(on, (one) => one.id === id, { bolt: true });
}

// Send on a sketch: the question it shows is answered with its words, again
// when sent again. Whether there was one.
export function sketchAnswered(
  on: Chat,
  thing: string,
  words: string,
): boolean {
  const ask = questionShowing(on.talk, thing);
  if (ask?.kind !== "sketch") return false;
  answered(on, (one) => one.id === ask.id, { picked: [words] }, true);
  return true;
}

// A tap on a quick question: what was picked, checked against it, and shown
// on the board too. A question already answered is changed only when the team
// says so (Change), and only the last one asked.
export function answerAsk(
  on: Chat,
  id: string,
  picked: string[],
  change = false,
): void {
  const all = messagesOf(on.talk).flatMap((one) => (one.ask ? [one.ask] : []));
  const ask = all.find((one) => one.id === id);
  if (!ask) throw new Refused("There is no such question in this chat.");
  if (ask.answered && !(change && all.findLast(isQuestion)?.id === id))
    throw new Refused("This question was answered already.");
  checkPicked(ask, picked);
  if (ask.kind === "answers" && ask.shows) {
    const board = on.store.board(on.exploration);
    on.store.saveBoard(on.exploration, tapped(board, ask, picked[0] as string));
  }
  answered(on, (one) => one.id === id, { picked }, ask.answered !== undefined);
}

function checkPicked(ask: Ask, picked: string[]): void {
  if (ask.kind === "sketch")
    throw new Refused("This is answered in the sketch, with Send.");
  if (ask.kind !== "answers") {
    if (picked.length !== 1 || picked[0] !== "yes")
      throw new Refused("This is answered with yes.");
    return;
  }
  const labels = new Set(ask.chips.map((chip) => chip.label));
  if (picked.length === 0 || picked.some((one) => !labels.has(one)))
    throw new Refused("Pick one of the answers given.");
  if (!ask.several && picked.length > 1) throw new Refused("Pick one answer.");
}

// Every open question folds as answered in their own words, and what showed
// it on the board waits no more. `which` narrows it.
export function answeredInOwnWords(
  on: Chat,
  which: (ask: Ask) => boolean = () => true,
): void {
  answered(on, which, { own: true });
}

function answered(
  on: Chat,
  which: (ask: Ask) => boolean,
  answer: NonNullable<Ask["answered"]>,
  again = false,
): void {
  const open = (one: CoachMessage) =>
    one.ask !== undefined && (again || !one.ask.answered) && which(one.ask);
  for (const message of messagesOf(on.talk).filter(open)) {
    const ask = message.ask as Ask;
    on.talk.rewrite(
      (one) => one.ask?.id === ask.id,
      (one) => ({ ...one, ask: { ...ask, answered: answer } as Ask }),
    );
    if ("own" in answer && isQuestion(ask) && ask.shows)
      on.store.saveBoard(
        on.exploration,
        settledInWords(on.store.board(on.exploration), ask),
      );
    logged(on.store, on.exploration, () => [askAnsweredEvent(ask, answer)]);
    if (ask.kind === "answers" && ask.expert?.finding)
      setFinding(
        on.store,
        on.exploration,
        ask.expert.finding,
        "bolt" in answer
          ? { state: "left" }
          : {
              state: "settled",
              how: "own" in answer ? OWN_WORDS : answer.picked.join(", "),
            },
      );
  }
}
