// Doodle's questions in the chat (decisions 0029 and 0110): a question with
// two or three short answers to tap (which the board may show too,
// question-board.ts), a question only a sketch answers, or what the team will
// get (ready), shown under its message. A tap sends a normal message of the person's, so the chat, its
// conversation.md and Doodle's memory stay plain words; the question then
// folds to what was picked. A question stays open while the person asks or
// says something else, until it is tapped, Doodle asks another, or Doodle
// says their words answered it; what they'll get folds with their words, so
// an outdated Hand off never stays. Never answered twice.
// Each one shown and answered is in the usage log, for the study.

import {
  type Ask,
  isQuestion,
  type KobbleStore,
  noteOf,
} from "@software-factory/core";

import type { Talk } from "../../coach/talk.ts";
import { Refused } from "../../refused.ts";
import { findingOf, setFinding } from "./expert-state.ts";
import { waitingSketches } from "./drawings.ts";
import {
  answerAsk,
  answeredInOwnWords,
  leftToBolt,
  openQuestion,
  sketchAnswered,
  questionShowing,
} from "./answering.ts";
import { type Asked, askOf } from "./ask-of.ts";
import { askWords, sameAsk, unchanged } from "./ask-words.ts";

// What the `ask` tool tells Doodle. The nudge: a turn that ends right after
// a tool with no words may be told it had no visible output, and Doodle then
// took the question for lost, apologised and asked again.
export const ASK_SHOWN =
  "It shows under your message, to tap: don't list the answers in your words. If you are told your response had no visible output, the question was shown.";
export const READY_SHOWN =
  "What they'll get shows under your message, with Hand off and Change something. Don't list it again.";
export const ASKED_ALREADY =
  "It is shown already, under your message. Don't ask it again.";
export const ONE_PER_ANSWER = "One question at a time: one is shown already.";
export const ASK_FOLDED = "The open question is marked as answered.";

// Doodle's questions in each exploration's chat: the one asked in the
// turn being written, put under that turn's answer once it is over (or as
// a message of its own when the answer said nothing), and the person's
// taps and words.
export class Asking {
  private readonly asked = new Map<
    string,
    { ask: Ask; from: number; settled?: string[] }
  >();
  private readonly on: {
    store: () => KobbleStore;
    talk: (id: string) => Talk;
    onChange: () => void;
    // The board moves to what shows the question.
    point: (id: string, thing: string) => void;
    // One was answered: something new to look at.
    decided?: (id: string, about: string) => void;
    // How many points the Expert's read leaves to the builder.
    ready?: (
      id: string,
      settled: { finding: string; how: string }[],
    ) => { left: number } | undefined;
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
    if (asked.kind === "answered") return this.foldAnswered(id);
    const built = this.check(id, asked);
    const kept = this.asked.get(id);
    if (kept) {
      if (sameAsk(kept.ask, built)) return ASKED_ALREADY;
      throw new Refused(ONE_PER_ANSWER);
    }
    const open = this.open(id);
    if (open && unchanged(open, built)) return ASKED_ALREADY;
    const settled = asked.settled ?? [];
    const ask = this.withRead(id, built, settled);
    this.asked.set(id, {
      ask,
      from: this.on.talk(id).messages.length,
      ...(ask.kind === "ready" && settled.length > 0
        ? { settled: settled.map((one) => one.how) }
        : {}),
    });
    return ask.kind === "ready" ? READY_SHOWN : ASK_SHOWN;
  }

  // What they'll get says what the Expert's read leaves to the builder.
  private withRead(
    id: string,
    ask: Ask,
    settled: NonNullable<Asked["settled"]>,
  ): Ask {
    if (ask.kind !== "ready") return ask;
    const read = this.on.ready?.(id, settled);
    return read ? { ...ask, read } : ask;
  }

  // The question as it would be kept, refused with why when it cannot be
  // asked; before anything slow (the Expert's read).
  check(id: string, asked: Asked): Ask {
    const store = this.on.store();
    const ask = askOf(asked, store.board(id));
    this.refuseWhileWaiting(id);
    if (!asked.finding || ask.kind !== "answers") return ask;
    const found = findingOf(store, id, asked.finding);
    if (!found || found.state === "settled" || found.state === "dropped")
      throw new Refused(
        `There is no finding “${asked.finding}” still to be asked.`,
      );
    return { ...ask, expert: noteOf(found) };
  }

  // The open question the team has not said anything about since it was
  // asked: the one thing that waits for them.
  private unheard(id: string): Ask | undefined {
    const talk = this.on.talk(id);
    const messages = [...talk.messages, ...talk.after];
    const at = messages.findLastIndex((one) => one.ask && !one.ask.answered);
    const said = messages.slice(at + 1).some((one) => one.from === "owner");
    return at < 0 || said ? undefined : messages[at]?.ask;
  }

  // The newest question still open in the chat.
  open(id: string): Ask | undefined {
    return openQuestion(this.on.talk(id));
  }

  // Doodle says the team's words answered the open question.
  private foldAnswered(id: string): string {
    if (this.unheard(id))
      throw new Refused("They have said nothing since you asked it.");
    this.foldInOwnWords(id);
    this.on.onChange();
    return ASK_FOLDED;
  }

  // What is still open folds as answered in their own words, and a question
  // answered so is something new to look at.
  private foldInOwnWords(id: string): void {
    const open = this.open(id);
    answeredInOwnWords(this.at(id));
    if (open && isQuestion(open))
      this.on.decided?.(
        id,
        `they answered “${askWords(open)}” in their own words`,
      );
  }

  // One question at a time: none waits in the chat for the team's first
  // word on it. What boards of before hold is only read, so nothing on them
  // waits.
  private refuseWhileWaiting(id: string): void {
    const earlier = this.unheard(id);
    if (!earlier || !isQuestion(earlier)) return;
    throw new Refused(
      `“${earlier.question}” is still waiting for the team. One question at a time: ask nothing more until it is answered.`,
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
    const { ask, settled = [] } = kept;
    if (ask.kind === "answers" && ask.expert?.finding)
      setFinding(this.on.store(), id, ask.expert.finding, { state: "asked" });
    const steps = settled.map(
      (how) =>
        `<!-- step: settled | ${how.replaceAll("-->", "").replaceAll("|", "/")} -->`,
    );
    // The new question takes the place of one still open. With no words
    // beside it, the box stands alone.
    this.foldInOwnWords(id);
    if (at < 0) talk.post({ from: "coach", text: steps.join("\n\n"), ask });
    else
      talk.rewrite(
        (one) => one === talk.messages[at],
        (one) => ({
          ...one,
          text: [one.text, ...steps].join("\n\n").trim(),
          ask,
        }),
      );
    const shown = isQuestion(ask) ? ask.shows?.[0] : undefined;
    if (shown) this.on.point(id, shown);
  }

  // The person typed or said something in the chat: what they'll get folds
  // (a question stays open).
  personSaid(id: string): void {
    answeredInOwnWords(this.at(id), (ask) => !isQuestion(ask));
  }

  // Let Bolt decide, under the Expert's question.
  bolt(id: string, ask: string): void {
    leftToBolt(this.at(id), ask);
    this.on.onChange();
  }

  // A tap: checked, folded to what was picked, shown on the board, and any
  // other open question folds as answered in their own words.
  tapped(id: string, ask: string, picked: string[], change = false): void {
    const question = openQuestion(this.on.talk(id));
    answerAsk(this.at(id), ask, picked, change);
    answeredInOwnWords(this.at(id));
    this.on.onChange();
    if (question && isQuestion(question))
      this.on.decided?.(
        id,
        `they answered “${question.question}” with “${picked.join(", ")}”`,
      );
  }

  // Send on a sketch; whether it answered a question.
  sketchAnswered(id: string, thing: string, words: string): boolean {
    const asked = sketchAnswered(this.at(id), thing, words);
    if (asked) {
      answeredInOwnWords(this.at(id));
      this.on.onChange();
      this.on.decided?.(id, `they sent the sketch ${thing}: “${words}”`);
    }
    return asked;
  }

  // The question a thing of the board shows, if one does.
  showing(id: string, thing: string): Ask | undefined {
    return questionShowing(this.on.talk(id), thing);
  }

  // Hand-off waits for the team's first word on the open question; after
  // that, handing off leaves it behind.
  refuseOpenQuestion(id: string): void {
    const open = this.unheard(id);
    if (open && isQuestion(open))
      throw new Refused(
        `“${open.question}” is still waiting for the team's answer.`,
      );
    // Sent with the Expert's question still open: nobody settled it.
    const left = this.open(id);
    answeredInOwnWords(this.at(id));
    if (left?.kind === "answers" && left.expert?.finding)
      setFinding(this.on.store(), id, left.expert.finding, { state: "left" });
  }

  // One question waits for the team at a time: a quick question in the
  // chat (asked in this turn, or one they have said nothing about yet) or a
  // choice on the board.
  waiting(id: string): boolean {
    return this.asked.has(id) || this.unheard(id) !== undefined;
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
