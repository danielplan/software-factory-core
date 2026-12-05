// Doodle's quick questions in the chat (decision 0029): a question with a
// few short answers to tap, or a statement to confirm, shown under its
// message. A tap sends a normal message of the person's, so the chat, its
// conversation.md and Doodle's memory stay plain words; the question then
// folds to what was picked. When the person writes something else
// instead, it folds as answered in their own words. Never answered twice.
// Each one shown and answered is in the usage log, for the study.

import { randomUUID } from "node:crypto";

import type { KobbleStore, Said } from "@software-factory/core";

import type { CoachMessage } from "../../api.ts";
import type { Talk } from "../../coach/talk.ts";
import { logged } from "../../kobble/logged-store.ts";
import { askAnsweredEvent } from "../../kobble/usage-log.ts";
import { Refused, refuseAny } from "../../refused.ts";
import { explorationOf } from "./actions.ts";
import { setGoal } from "./goals.ts";

type Ask = NonNullable<Said["ask"]>;
type Chip = Extract<Ask, { kind: "answers" }>["chips"][number];

// How many answers a quick question has, and how long each may be: short
// enough to tap and read at a glance.
export const ASK_LIMITS = { chips: { min: 2, max: 4 }, label: 40, line: 80 };

// What Doodle gives the `ask` tool.
export type Asked = {
  kind: "answers" | "confirm";
  question?: string;
  about?: string;
  chips?: Chip[];
  several?: boolean;
  statement?: string;
  goal?: boolean;
};

// The quick question as kept under Doodle's message, from what it gave;
// refused with why when it does not fit (too many or too long answers, a
// goal to confirm that is not written yet).
export function askOf(
  store: KobbleStore,
  exploration: string,
  asked: Asked,
): Ask {
  const id = `ask-${randomUUID().slice(0, 8)}`;
  if (asked.kind === "confirm") return confirmOf(store, exploration, id, asked);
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

// A statement to confirm; the goal on the Goal card when `goal`, in its
// words when no other are given.
function confirmOf(
  store: KobbleStore,
  exploration: string,
  id: string,
  asked: Asked,
): Ask {
  const goal = explorationOf(store, exploration).goal;
  if (asked.goal && !goal?.text)
    throw new Refused(
      "Write the goal on the Goal card first (set_goal with its text), then ask them to confirm it.",
    );
  const statement =
    asked.statement?.trim() || (asked.goal ? (goal?.text ?? "") : "");
  if (!statement) throw new Refused("statement: say what they confirm");
  return {
    id,
    kind: "confirm",
    statement,
    ...(asked.goal ? { goal: true } : {}),
  };
}

// The words Doodle's message carries when it said nothing beside the
// question.
export function askWords(ask: Ask): string {
  return ask.kind === "answers" ? ask.question : ask.statement;
}

// An answer that said nothing but the steps it took says the question.
function withWords(text: string, ask: Ask): string {
  const words = text.replaceAll(/<!-- step: [a-z_]+ -->/g, "").trim();
  return words ? text : `${text}\n\n${askWords(ask)}`.trim();
}

// A tap on a quick question: what was picked, checked against it. The goal
// it confirms is agreed, as when the person agrees to it on its card.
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
  if (ask.kind === "confirm" && ask.goal)
    setGoal(on.store, on.exploration, { agreed: true });
  answered(on, (one) => one.id === id, { picked });
}

function checkPicked(ask: Ask, picked: string[]): void {
  if (ask.kind === "confirm") {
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

// Doodle's quick questions in each exploration's chat: the one asked in the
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

  // The `ask` tool: kept for the answer being written (a second one in the
  // same turn takes the first one's place).
  ask(id: string, asked: Asked): string {
    const ask = askOf(this.on.store(), id, asked);
    this.asked.set(id, { ask, from: this.on.talk(id).messages.length });
    return "It shows under your answer, to tap. Do not list the answers in your words; end your answer now and wait for theirs.";
  }

  // A turn is over: its quick question goes under its answer; with no
  // answer kept (it failed), it is dropped.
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

  // A tap: checked, folded to what was picked (a goal confirmed is agreed),
  // and any other open question folds as answered in their own words.
  tapped(id: string, ask: string, picked: string[]): void {
    answerAsk(this.at(id), ask, picked);
    answeredInOwnWords(this.at(id));
    this.on.onChange();
  }

  private at(id: string) {
    return { store: this.on.store(), talk: this.on.talk(id), exploration: id };
  }
}
