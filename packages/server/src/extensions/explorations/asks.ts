// Doodle's question box in the chat (decision 0029): a question with two or
// three short answers to tap, or what the team will get (ready), shown
// under its message. A tap sends a normal message of the person's, so the chat, its
// conversation.md and Doodle's memory stay plain words; the question then
// folds to what was picked. When the person writes something else
// instead, it folds as answered in their own words. Never answered twice.
// Each one shown and answered is in the usage log, for the study.

import { randomUUID } from "node:crypto";

import type { Board, KobbleStore, Said } from "@software-factory/core";

import type { CoachMessage } from "../../api.ts";
import type { Talk } from "../../coach/talk.ts";
import { logged } from "../../kobble/logged-store.ts";
import { askAnsweredEvent } from "../../kobble/usage-log.ts";
import { Refused, refuseAny } from "../../refused.ts";
import { openChoice } from "./choice-rules.ts";
import { waysWaiting } from "./drawings.ts";

type Ask = NonNullable<Said["ask"]>;
type Chip = Extract<Ask, { kind: "answers" }>["chips"][number];

// How many answers a question has: two or three. How long each is stays
// Doodle's guide's advice (short enough to tap and read at a glance), never
// a refusal.
export const ASK_LIMITS = { chips: { min: 2, max: 3 } };

// What you'll get (ready): 2 to 4 lines, in the product's own words.
export const READY_LINES = { min: 2, max: 4 };

// The journeys drawn on the ready card: how many, and how many steps each.
export const READY_JOURNEYS = { journeys: 4, steps: 8, settled: 6 };

export type ReadyJourney = {
  name: string;
  steps: { step: string; needs?: string }[];
};

// The ready card as kept under Doodle's message: the lines Doodle gave, and
// the journeys and settled points drawn beside them. Refused with why while
// a choice is open on the board, or when the lines do not fit.
export function readyOf(
  lines: string[],
  board: Board,
  drawn: { journeys?: ReadyJourney[]; settled?: string[] } = {},
): Ask {
  const given = lines.map((one) => one.trim()).filter(Boolean);
  const { min, max } = READY_LINES;
  const open = openChoice(board);
  const journeys = (drawn.journeys ?? []).map(journeyOf);
  const settled = (drawn.settled ?? [])
    .map((one) => one.trim())
    .filter(Boolean);
  refuseAny({
    ...(open
      ? {
          ready: `${open.id} is still open: the team decides it on the board first.`,
        }
      : {}),
    ...(given.length < min || given.length > max
      ? { lines: `give ${String(min)} to ${String(max)} lines` }
      : {}),
    ...drawnRefused(journeys, settled),
  });
  return {
    id: `ask-${randomUUID().slice(0, 8)}`,
    kind: "ready",
    lines: given,
    ...(journeys.length > 0 ? { journeys } : {}),
    ...(settled.length > 0 ? { settled } : {}),
  };
}

function journeyOf(journey: ReadyJourney): ReadyJourney {
  return {
    name: journey.name.trim(),
    steps: journey.steps
      .map((one) => {
        const needs = one.needs?.trim();
        return { step: one.step.trim(), ...(needs ? { needs } : {}) };
      })
      .filter((one) => one.step),
  };
}

// Why the drawing does not fit: too many journeys or settled points, a
// journey with no name or no steps, too many steps.
function drawnRefused(
  journeys: ReadyJourney[],
  settled: string[],
): Record<string, string> {
  const limits = READY_JOURNEYS;
  const refused: Record<string, string> = {};
  if (journeys.length > limits.journeys)
    refused["journeys"] = `give at most ${String(limits.journeys)} journeys`;
  if (journeys.some((one) => !one.name))
    refused["name"] = "each journey needs its name";
  if (journeys.some((one) => one.steps.length === 0))
    refused["steps"] = "each journey needs its steps";
  else if (journeys.some((one) => one.steps.length > limits.steps))
    refused["steps"] = `at most ${String(limits.steps)} steps a journey`;
  if (settled.length > limits.settled)
    refused["settled"] = `at most ${String(limits.settled)} settled points`;
  return refused;
}

// What Doodle gives the `ask` tool.
export type Asked = {
  kind: "answers" | "ready";
  question?: string;
  about?: string;
  chips?: Chip[];
  several?: boolean;
  lines?: string[];
  journeys?: ReadyJourney[];
  settled?: string[];
};

// The question as kept under Doodle's message, from what it gave; refused
// with why when it does not fit (too few or too many answers).
// `ready` is readyOf's, which needs the board.
export function askOf(asked: Asked, board: Board): Ask {
  if (asked.kind === "ready")
    return readyOf(asked.lines ?? [], board, {
      ...(asked.journeys ? { journeys: asked.journeys } : {}),
      ...(asked.settled ? { settled: asked.settled } : {}),
    });
  const id = `ask-${randomUUID().slice(0, 8)}`;
  const question = asked.question?.trim() ?? "";
  const chips = (asked.chips ?? []).map((chip) => ({
    label: chip.label.trim(),
    ...(chip.line?.trim() ? { line: chip.line.trim() } : {}),
    ...(chip.icon ? { icon: chip.icon } : {}),
  }));
  refuseAny({
    ...(question ? {} : { question: "say the question you ask" }),
    ...chipsRefused(chips),
  });
  const about = asked.about?.trim();
  return {
    id,
    kind: "answers",
    question,
    ...(about ? { about } : {}),
    chips,
    ...(asked.several ? { several: true } : {}),
  };
}

// Why the answers do not fit: too few or too many, empty, or the same.
function chipsRefused(chips: Chip[]): Record<string, string> {
  const { min, max } = ASK_LIMITS.chips;
  const refused: Record<string, string> = {};
  if (chips.length < min || chips.length > max)
    refused["chips"] = `give ${String(min)} to ${String(max)} short answers`;
  if (chips.some((chip) => !chip.label))
    refused["label"] = "each answer needs its words";
  else if (new Set(chips.map((chip) => chip.label)).size < chips.length)
    refused["label"] = "each answer different";
  return refused;
}

// What the `ask` tool tells Doodle: the question is shown, and what a
// "no visible output" nudge after it means.
export const ASK_SHOWN =
  "It shows under your answer, to tap. Do not list the answers in your words; end your answer now and wait for theirs. If you are then told your response had no visible output: your words and this question were shown; end with one short line, without asking again or saying it may not have shown.";
export const READY_SHOWN =
  "What they'll get shows under your answer, with Hand off and Change something. Do not list it again in your words; end your answer now and wait for the team.";
export const ASKED_ALREADY =
  "You asked this already in this answer: it is shown under your message, and the team saw your words. Do not ask again or apologise; end with one short line.";
export const ONE_PER_ANSWER =
  "One question per answer, and it is asked last: it is shown already. End your answer now.";

// The same question, asked twice in one turn.
function sameAsk(one: Ask, other: Ask): boolean {
  const plain = (words: string) => words.trim().toLowerCase();
  return (
    plain(askWords(one)) === plain(askWords(other)) ||
    (one.kind === "answers" &&
      other.kind === "answers" &&
      one.chips.map((chip) => chip.label).join("\n") ===
        other.chips.map((chip) => chip.label).join("\n"))
  );
}

// The words Doodle's message carries when it said nothing beside the
// question.
export function askWords(ask: Ask): string {
  if (ask.kind === "ready") return ask.lines.join("\n");
  if (ask.kind === "result") return ask.result.join("\n");
  return ask.kind === "answers" ? ask.question : ask.statement;
}

// An answer that said nothing but the steps it took says the question.
function withWords(text: string, ask: Ask): string {
  const words = text.replaceAll(/<!-- step: [^>]*? -->/g, "").trim();
  return words ? text : `${text}\n\n${askWords(ask)}`.trim();
}

// A tap on a quick question: what was picked, checked against it.
export function answerAsk(
  on: { store: KobbleStore; talk: Talk; exploration: string },
  id: string,
  picked: string[],
): void {
  const message = on.talk.messages.find((one) => one.ask?.id === id);
  const ask = message?.ask;
  if (!ask) throw new Refused("There is no such question in this chat.");
  if (ask.answered) throw new Refused("This question was answered already.");
  checkPicked(ask, picked);
  answered(on, (one) => one.id === id, { picked });
}

function checkPicked(ask: Ask, picked: string[]): void {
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

// The person wrote something else: every open quick question folds as
// answered in their own words.
export function answeredInOwnWords(on: {
  store: KobbleStore;
  talk: Talk;
  exploration: string;
}): void {
  answered(on, () => true, { own: true });
}

function answered(
  on: { store: KobbleStore; talk: Talk; exploration: string },
  which: (ask: Ask) => boolean,
  answer: NonNullable<Ask["answered"]>,
): void {
  const open = (one: CoachMessage) =>
    one.ask !== undefined && !one.ask.answered && which(one.ask);
  for (const message of [...on.talk.messages, ...on.talk.after].filter(open)) {
    const ask = message.ask as Ask;
    on.talk.rewrite(
      (one) => one.ask?.id === ask.id,
      (one) => ({ ...one, ask: { ...ask, answered: answer } }),
    );
    logged(on.store, on.exploration, () => [askAnsweredEvent(ask, answer)]);
  }
}

// What to do with ways the team went on past without tapping one.
const WAYS_WORKED_ON =
  " If the team has worked on past them (a prototype is built on one way, or they keep working in one), that way is the pick: settle it yourself with pick_way and say so in one line.";

// Doodle's questions in each exploration's chat: the one asked in the
// turn being written, put under that turn's answer once it is over (or as
// a message of its own when the answer said nothing), and the person's
// taps and words.
export class Asking {
  private readonly asked = new Map<string, { ask: Ask; from: number }>();
  private readonly on: {
    store: () => KobbleStore;
    talk: (id: string) => Talk;
    onChange: () => void;
  };

  constructor(on: Asking["on"]) {
    this.on = on;
  }

  // The `ask` tool: kept for the answer being written, one per answer. The
  // same question again in the same turn is not asked twice: Claude Code may
  // nudge a turn that ended right after the tool ("no visible output"), and
  // Doodle then took it for a lost message, apologised and asked again (X-2
  // in Coval); another question is refused.
  ask(id: string, asked: Asked): string {
    const board = this.on.store().board(id);
    const ask = askOf(asked, board);
    const choice = openChoice(board)?.title;
    const ways = choice ? null : waysWaiting(board);
    const waiting = choice ?? ways;
    if (waiting)
      throw new Refused(
        `“${waiting}” is still waiting on the board for the team to pick. One question at a time: ask nothing in the chat until it is picked.` +
          (ways ? WAYS_WORKED_ON : ""),
      );
    const kept = this.asked.get(id);
    if (kept) {
      if (sameAsk(kept.ask, ask)) return ASKED_ALREADY;
      throw new Refused(ONE_PER_ANSWER);
    }
    this.asked.set(id, { ask, from: this.on.talk(id).messages.length });
    return ask.kind === "ready" ? READY_SHOWN : ASK_SHOWN;
  }

  // The question comes last: what Doodle does to the board or the plan
  // after it, in the same answer, is refused with why.
  notAfterAsk(id: string): void {
    if (this.asked.has(id))
      throw new Refused(
        "You asked already, and the question comes last: make your changes first. Do this in your next answer.",
      );
  }

  // A turn is over: its question goes under its answer; with no answer kept
  // (it failed), it is dropped.
  turnEnded(id: string, answered: boolean): void {
    const kept = this.asked.get(id);
    this.asked.delete(id);
    if (!kept || !answered) return;
    const talk = this.on.talk(id);
    const at = talk.messages.findLastIndex(
      (one, index) => index >= kept.from && one.from === "coach",
    );
    const { ask } = kept;
    if (at < 0) talk.post({ from: "coach", text: askWords(ask), ask });
    else
      talk.rewrite(
        (one) => one === talk.messages[at],
        (one) => ({ ...one, text: withWords(one.text, ask), ask }),
      );
  }

  // The person typed or said something in the chat: an open quick
  // question folds as answered in their own words.
  personSaid(id: string): void {
    answeredInOwnWords(this.at(id));
  }

  // A tap: checked, folded to what was picked,
  // and any other open question folds as answered in their own words.
  tapped(id: string, ask: string, picked: string[]): void {
    answerAsk(this.at(id), ask, picked);
    answeredInOwnWords(this.at(id));
    this.on.onChange();
  }

  // One question waits for the team at a time: a quick question in the
  // chat (asked in this turn, or still open) or a choice on the board.
  waiting(id: string): boolean {
    if (this.asked.has(id)) return true;
    const talk = this.on.talk(id);
    return [...talk.messages, ...talk.after].some(
      (one) => one.ask !== undefined && !one.ask.answered,
    );
  }

  // A new choice on the board, refused while a question waits in the chat.
  noQuestionWaiting(id: string): void {
    if (this.waiting(id))
      throw new Refused(
        "A question already waits for the team in the chat. One question at a time: add the choice once it is answered.",
      );
  }

  private at(id: string) {
    return { store: this.on.store(), talk: this.on.talk(id), exploration: id };
  }
}
