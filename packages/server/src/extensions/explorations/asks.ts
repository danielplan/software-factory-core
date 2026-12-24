// Doodle's questions in the chat (decisions 0029 and 0110): a question with
// two or three short answers to tap (which the board may show too,
// question-board.ts), a question only a sketch answers, or what the team will
// get (ready), shown under its message. A tap sends a normal message of the person's, so the chat, its
// conversation.md and Doodle's memory stay plain words; the question then
// folds to what was picked. When the person writes something else
// instead, it folds as answered in their own words. Never answered twice.
// Each one shown and answered is in the usage log, for the study.

import { randomUUID } from "node:crypto";

import {
  type Ask,
  type Board,
  isQuestion,
  type KobbleStore,
} from "@software-factory/core";

import type { Talk } from "../../coach/talk.ts";
import { Refused, refuseAny } from "../../refused.ts";
import { openChoice } from "./choice-rules.ts";
import { ideasHeldBack } from "./card.ts";
import { waitingSketches, waysWaiting } from "./drawings.ts";
import { boardAnswers, sketchShown } from "./question-board.ts";
import {
  answerAsk,
  answeredInOwnWords,
  openQuestion,
  sketchAnswered,
  questionShowing,
} from "./answering.ts";

type Chip = Extract<Ask, { kind: "answers" }>["chips"][number];

// How many answers a question has: two or three. How long each is stays
// Doodle's guide's advice (short enough to tap and read at a glance), never
// a refusal.
export const ASK_LIMITS = { chips: { min: 2, max: 3 } };

// What you'll get (ready): 2 to 4 lines, in the product's own words.
export const READY_LINES = { min: 2, max: 4 };

// The ready card as kept under Doodle's message: only the lines Doodle gave.
// Refused with why while a choice is open on the board, or when the lines do
// not fit.
export function readyOf(lines: string[], board: Board): Ask {
  const given = lines.map((one) => one.trim()).filter(Boolean);
  const { min, max } = READY_LINES;
  const open = openChoice(board);
  refuseAny({
    ...(open
      ? {
          ready: `${open.id} is still open: the team decides it on the board first.`,
        }
      : {}),
    ...(given.length < min || given.length > max
      ? { lines: `give ${String(min)} to ${String(max)} lines` }
      : {}),
  });
  return {
    id: `ask-${randomUUID().slice(0, 8)}`,
    kind: "ready",
    lines: given,
  };
}

// What Doodle gives the `ask` tool.
export type Asked = {
  kind: "answers" | "sketch" | "ready";
  question?: string;
  // The board's things that show the question too, and the answer
  // recommended (its label).
  shows?: string[];
  recommended?: string;
  about?: string;
  chips?: Chip[];
  several?: boolean;
  lines?: string[];
};

// The question as kept under Doodle's message, from what it gave; refused
// with why when it does not fit (too few or too many answers).
// `ready` is readyOf's, which needs the board.
export function askOf(asked: Asked, board: Board): Ask {
  if (asked.kind === "ready") return readyOf(asked.lines ?? [], board);
  const id = `ask-${randomUUID().slice(0, 8)}`;
  const question = asked.question?.trim() ?? "";
  const shows = asked.shows?.length ? asked.shows : undefined;
  const sayIt: Record<string, string> = question
    ? {}
    : { question: "say the question you ask" };
  if (asked.kind === "sketch") {
    refuseAny(
      shows ? sayIt : { ...sayIt, shows: "name the sketch that answers it" },
    );
    sketchShown(board, shows as string[]);
    return { id, kind: "sketch", question, shows: shows as string[] };
  }
  const given = shows ? boardAnswers(board, shows) : givenAnswers(asked);
  refuseAny({ ...sayIt, ...(shows ? {} : chipsRefused(given.chips)) });
  return answersAsk({ id, question, shows }, given, asked);
}

function answersAsk(
  ask: { id: string; question: string; shows: string[] | undefined },
  given: { chips: Chip[]; recommended?: string },
  asked: Asked,
): Ask {
  const { id, question, shows } = ask;
  const recommended = recommendedIn(given, asked.recommended);
  const about = asked.about?.trim();
  return {
    id,
    kind: "answers",
    question,
    ...(about ? { about } : {}),
    chips: given.chips,
    ...(shows ? { shows } : {}),
    ...(recommended ? { recommended } : {}),
    ...(asked.several && !shows ? { several: true } : {}),
  };
}

function givenAnswers(asked: Asked): { chips: Chip[]; recommended?: string } {
  const chips = (asked.chips ?? []).map((chip) => ({
    label: chip.label.trim(),
    ...(chip.line?.trim() ? { line: chip.line.trim() } : {}),
    ...(chip.icon ? { icon: chip.icon } : {}),
  }));
  return { chips };
}

// The label recommended: the one Doodle names, else the table's.
function recommendedIn(
  given: { chips: Chip[]; recommended?: string },
  asked: string | undefined,
): string | undefined {
  const named = asked?.trim();
  if (!named) return given.recommended;
  if (!given.chips.some((chip) => chip.label === named))
    throw new Refused("Recommend one of the answers, by its label.");
  return named;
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
  return ask.kind === "confirm" ? ask.statement : ask.question;
}

// An answer that said nothing but the steps it took says the question.
function withWords(text: string, ask: Ask): string {
  const words = text.replaceAll(/<!-- step: [^>]*? -->/g, "").trim();
  return words ? text : `${text}\n\n${askWords(ask)}`.trim();
}

// What to do with ways the team went on past without tapping one.
const WAYS_WORKED_ON =
  " If the team has worked on past them (a prototype is built on one way, or they keep working in one), that way is the pick: settle it yourself with pick_way and say so in one line.";

// What the board has waiting for a pick that this question does not show.
function waitingOnBoard(board: Board, ask: Ask) {
  const shown = new Set(isQuestion(ask) ? (ask.shows ?? []) : []);
  const choice = openChoice(board);
  if (choice && !shown.has(choice.id))
    return { what: choice.title, ways: false };
  const covered = board.things.some(
    (one) => one.kind === "drawing" && one.way && shown.has(one.id),
  );
  const ways = covered ? null : waysWaiting(board);
  if (ways) return { what: ways, ways: true };
  const sketch = waitingSketches(board).find((one) => !shown.has(one.id));
  return sketch ? { what: sketch.title, ways: false, sketch: sketch.id } : null;
}

// How to put a sketch that waits unasked to the team.
const askSketch = (id: string) =>
  ` Ask it with kind sketch naming ${id}, or take it off (remove).`;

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
    // The board moves to what shows the question.
    point: (id: string, thing: string) => void;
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
    // Nothing is shown as ready while Doodle's own ideas are unanswered.
    const held =
      asked.kind === "ready" ? ideasHeldBack(this.on.store().card(id)) : null;
    if (held) throw new Refused(held);
    const ask = askOf(asked, board);
    this.refuseWhileWaiting(id, board, ask);
    const kept = this.asked.get(id);
    if (kept) {
      if (sameAsk(kept.ask, ask)) return ASKED_ALREADY;
      throw new Refused(ONE_PER_ANSWER);
    }
    this.asked.set(id, { ask, from: this.on.talk(id).messages.length });
    return ask.kind === "ready" ? READY_SHOWN : ASK_SHOWN;
  }

  // One question at a time: nothing else waits, on the board (unless this
  // question is shown by it) or in the chat.
  private refuseWhileWaiting(id: string, board: Board, ask: Ask): void {
    const onBoard = waitingOnBoard(board, ask);
    const earlier = openQuestion(this.on.talk(id));
    const chatted =
      earlier && isQuestion(earlier) ? earlier.question : undefined;
    const waiting = onBoard?.what ?? chatted;
    if (!waiting) return;
    throw new Refused(
      `“${waiting}” is still waiting for the team. One question at a time: ask nothing more until it is answered.` +
        (onBoard?.ways ? WAYS_WORKED_ON : "") +
        (onBoard?.sketch ? askSketch(onBoard.sketch) : ""),
    );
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
    const shown = isQuestion(ask) ? ask.shows?.[0] : undefined;
    if (shown) this.on.point(id, shown);
  }

  // The person typed or said something in the chat: an open quick
  // question folds as answered in their own words.
  personSaid(id: string): void {
    answeredInOwnWords(this.at(id));
    this.settleSketches(id);
  }

  // A sketch that waits without a question naming it is settled by their
  // words too.
  private settleSketches(id: string): void {
    const board = this.on.store().board(id);
    const waiting = new Set(waitingSketches(board).map((one) => one.id));
    if (waiting.size === 0) return;
    const things = board.things.map((one) =>
      one.kind === "drawing" && waiting.has(one.id)
        ? { ...one, ownWords: true as const }
        : one,
    );
    this.on.store().saveBoard(id, { ...board, things });
  }

  // Hand off pressed: a question only the chat has folds; one the board
  // shows stays open, and the hand-off waits for it.
  handOffAsked(id: string): void {
    answeredInOwnWords(this.at(id), (ask) => !isQuestion(ask) || !ask.shows);
  }

  // A tap: checked, folded to what was picked, shown on the board, and any
  // other open question folds as answered in their own words.
  tapped(id: string, ask: string, picked: string[], change = false): void {
    answerAsk(this.at(id), ask, picked, change);
    answeredInOwnWords(this.at(id));
    this.on.onChange();
  }

  // Send on a sketch; whether it answered a question.
  sketchAnswered(id: string, thing: string, words: string): boolean {
    const asked = sketchAnswered(this.at(id), thing, words);
    if (asked) {
      answeredInOwnWords(this.at(id));
      this.on.onChange();
    }
    return asked;
  }

  // The question a thing of the board shows, if one does.
  showing(id: string, thing: string): Ask | undefined {
    return questionShowing(this.on.talk(id), thing);
  }

  // Hand-off waits for the open question.
  refuseOpenQuestion(id: string): void {
    const open = openQuestion(this.on.talk(id));
    const waiting =
      open && isQuestion(open)
        ? open.question
        : waitingSketches(this.on.store().board(id))[0]?.title;
    if (waiting)
      throw new Refused(`“${waiting}” is still waiting for the team's answer.`);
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
    if (this.waiting(id) || waitingSketches(this.on.store().board(id))[0])
      throw new Refused(
        "A question already waits for the team. One question at a time: add it once that is answered, or change the one that waits (draw with its id).",
      );
  }

  private at(id: string) {
    return { store: this.on.store(), talk: this.on.talk(id), exploration: id };
  }
}
