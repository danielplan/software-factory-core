// Doodle's quick questions in the chat (decision 0029): a question with a
// few short answers to tap, or a statement to confirm, shown under its
// message. A tap sends a normal message of the person's, so the chat, its
// conversation.md and Doodle's memory stay plain words; the question then
// folds to what was picked. When the person writes something else
// instead, it folds as answered in their own words. Never answered twice.
// Each one shown and answered is in the usage log, for the study.

import { randomUUID } from "node:crypto";

import type {
  Board,
  KobbleStore,
  PlanCard,
  Said,
} from "@software-factory/core";

import type { CoachMessage } from "../../api.ts";
import type { Talk } from "../../coach/talk.ts";
import { logged } from "../../kobble/logged-store.ts";
import { askAnsweredEvent } from "../../kobble/usage-log.ts";
import { Refused, refuseAny } from "../../refused.ts";
import { agreeLines, shapingLines } from "./card.ts";
import { waysWaiting } from "./drawings.ts";

type Ask = NonNullable<Said["ask"]>;
type Result = Extract<Ask, { kind: "result" }>;
type Chip = Extract<Ask, { kind: "answers" }>["chips"][number];

// How many answers a quick question has, and how long each may be: short
// enough to tap and read at a glance.
export const ASK_LIMITS = { chips: { min: 2, max: 4 }, label: 40, line: 80 };

// Where things stand, as Doodle gives the `wrap_up` tool: what is still
// open and what the team can do next.
export const WRAP_LIMITS = { open: 6, line: 120 };
export type Wrapped = { open: string[]; next?: string };
type Wrap = NonNullable<Said["wrap"]>;

function wrapOf(wrapped: Wrapped): Wrap {
  const open = wrapped.open.map((one) => one.trim()).filter(Boolean);
  const next = wrapped.next?.trim();
  return { open, ...(next ? { next } : {}) };
}

// What you'll get (decision 0075): 2 to 4 lines, in the product's own
// words, and up to three picks.
export const RESULT_LINES = { min: 2, max: 4, line: 160 };

// The "What you'll get" card as kept under Doodle's message: the lines
// Doodle gave, and a pick for each plan line that shapes the outcome and is
// still only proposed (its text, Doodle's pick, and why). Refused with why
// when it does not fit or nothing shapes the outcome (then there is nothing
// to show: the result is said in Doodle's words).
export function resultOf(result: string[], card: PlanCard | null): Result {
  const lines = result.map((one) => one.trim()).filter(Boolean);
  const picks = shapingLines(card).map((one) => ({
    id: one.id,
    title: one.text,
    ...(one.why ? { why: one.why } : {}),
  }));
  const { min, max, line } = RESULT_LINES;
  refuseAny({
    ...(picks.length > 0
      ? {}
      : {
          card: "Nothing shapes what the person gets: no line is marked shapes and still proposed, so there is nothing to show; say the result in your words.",
        }),
    ...(lines.length < min || lines.length > max
      ? { result: `give ${String(min)} to ${String(max)} lines` }
      : {}),
    ...(lines.some((one) => one.length > line)
      ? { line: `each line at most ${String(line)} letters` }
      : {}),
  });
  return {
    id: `ask-${randomUUID().slice(0, 8)}`,
    kind: "result",
    result: lines,
    picks,
  };
}

// What Doodle gives the `ask` tool.
export type Asked = {
  kind: "answers" | "confirm";
  question?: string;
  about?: string;
  chips?: Chip[];
  several?: boolean;
  statement?: string;
};

// The quick question as kept under Doodle's message, from what it gave;
// refused with why when it does not fit (too few, too many or too long
// answers, nothing to confirm).
export function askOf(asked: Asked): Ask {
  const id = `ask-${randomUUID().slice(0, 8)}`;
  if (asked.kind === "confirm") return confirmOf(id, asked);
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

// Why the answers do not fit: too few or too many, too long, or the same.
function chipsRefused(chips: Chip[]): Record<string, string> {
  const { min, max } = ASK_LIMITS.chips;
  const refused: Record<string, string> = {};
  if (chips.length < min || chips.length > max)
    refused["chips"] = `give ${String(min)} to ${String(max)} short answers`;
  if (chips.some((chip) => !chip.label || chip.label.length > ASK_LIMITS.label))
    refused["label"] =
      `each answer at most ${String(ASK_LIMITS.label)} letters`;
  else if (new Set(chips.map((chip) => chip.label)).size < chips.length)
    refused["label"] = "each answer different";
  if (chips.some((chip) => (chip.line?.length ?? 0) > ASK_LIMITS.line))
    refused["line"] = `each line at most ${String(ASK_LIMITS.line)} letters`;
  return refused;
}

// A statement to confirm.
function confirmOf(id: string, asked: Asked): Ask {
  const statement = asked.statement?.trim() ?? "";
  if (!statement) throw new Refused("statement: say what they confirm");
  return { id, kind: "confirm", statement };
}

// What the `ask` tool tells Doodle: the question is shown, and what a
// "no visible output" nudge after it means.
export const ASK_SHOWN =
  "It shows under your answer, to tap. Do not list the answers in your words; end your answer now and wait for theirs. If you are then told your response had no visible output: your words and this question were shown; end with one short line, without asking again or saying it may not have shown.";
export const RESULT_SHOWN =
  "What you'll get shows under your answer, with the picks and Looks right. Do not list them again in your words; end your answer now and wait for the team: the hand-off waits until they pressed Looks right.";
export const ASKED_ALREADY =
  "You asked this already in this answer: it is shown under your message, and the team saw your words. Do not ask again or apologise; end with one short line.";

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
  // Looks right: the lines it showed are agreed (never any the team did not
  // see: only those still proposed).
  if (ask.kind === "result") agreeShown(on.store, on.exploration, ask);
  answered(on, (one) => one.id === id, { picked });
}

function agreeShown(store: KobbleStore, id: string, ask: Result): void {
  const card = store.card(id);
  if (card) store.saveCard(id, agreeLines(card, ask.picks));
}

function checkPicked(ask: Ask, picked: string[]): void {
  if (ask.kind !== "answers") {
    if (picked.length !== 1 || picked[0] !== "yes")
      throw new Refused("A statement is confirmed with yes.");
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

// A change with screens (a screen sketch on the board) that no prototype
// shows yet: what the team will get is shown only once they tried one.
function screensWithoutPrototype(board: Board): boolean {
  const things = board.things;
  const screens = things.some(
    (one) =>
      one.kind === "drawing" &&
      !one.aside &&
      (one.drawing.form === "screen" || one.drawing.form === "screens"),
  );
  return screens && !things.some((one) => one.kind === "prototype");
}

// Doodle's quick questions in each exploration's chat: the one asked in the
// turn being written, put under that turn's answer once it is over (or as
// a message of its own when the answer said nothing), and the person's
// taps and words.
export class Asking {
  private readonly asked = new Map<string, { ask: Ask; from: number }>();
  private readonly wrapped = new Map<string, { wrap: Wrap; from: number }>();
  private readonly on: {
    store: () => KobbleStore;
    talk: (id: string) => Talk;
    onChange: () => void;
  };

  constructor(on: Asking["on"]) {
    this.on = on;
  }

  // The `ask` tool: kept for the answer being written (a second one in the
  // same turn takes the first one's place). The same question again in the
  // same turn is not asked twice: Claude Code may nudge a turn that ended
  // right after the tool ("no visible output"), and Doodle then took it
  // for a lost message, apologised and asked again (X-2 in Coval).
  ask(id: string, asked: Asked): string {
    const choice =
      this.openChoice(id) ?? waysWaiting(this.on.store().board(id));
    if (choice)
      throw new Refused(
        `“${choice}” is still waiting on the board for the team to pick. One question at a time: ask nothing in the chat until it is picked.`,
      );
    const ask = askOf(asked);
    const kept = this.asked.get(id);
    if (kept && sameAsk(kept.ask, ask)) return ASKED_ALREADY;
    this.asked.set(id, { ask, from: this.on.talk(id).messages.length });
    return ASK_SHOWN;
  }

  // The `show_result` tool: What you'll get, kept for the answer being
  // written, as a quick question is (a second one takes the first one's
  // place).
  result(id: string, result: string[]): string {
    if (screensWithoutPrototype(this.on.store().board(id)))
      throw new Refused(
        "Not yet: this change has screens and the team has not tried a prototype. Offer to make it first (one line); show what they will get once they have tried it.",
      );
    const ask = resultOf(result, this.on.store().card(id));
    this.asked.set(id, { ask, from: this.on.talk(id).messages.length });
    return RESULT_SHOWN;
  }

  // The `wrap_up` tool: kept for the answer being written.
  wrap(id: string, wrapped: Wrapped): string {
    const wrap = wrapOf(wrapped);
    this.wrapped.set(id, { wrap, from: this.on.talk(id).messages.length });
    return "It shows under your answer, with the buttons. Do not list the open things again in your words; end your answer now.";
  }

  // A turn is over: its quick question (or where things stand) goes under
  // its answer; with no answer kept (it failed), it is dropped.
  turnEnded(id: string, answered: boolean): void {
    this.wrapEnded(id, answered);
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

  private wrapEnded(id: string, answered: boolean): void {
    const kept = this.wrapped.get(id);
    this.wrapped.delete(id);
    if (!kept || !answered) return;
    const talk = this.on.talk(id);
    const at = talk.messages.findLastIndex(
      (one, index) => index >= kept.from && one.from === "coach",
    );
    if (at < 0) return;
    talk.rewrite(
      (one) => one === talk.messages[at],
      (one) => ({ ...one, wrap: kept.wrap }),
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

  private openChoice(id: string): string | null {
    const board = this.on.store().board(id);
    const open = board.things.find(
      (one) => one.kind === "choice" && one.chosen === null,
    );
    return open && open.kind === "choice" ? open.title : null;
  }

  private at(id: string) {
    return { store: this.on.store(), talk: this.on.talk(id), exploration: id };
  }
}
