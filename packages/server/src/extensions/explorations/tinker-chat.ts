// Tinker in the exploration's chat: a member of the group, beside the team
// and Doodle. When it starts on a prototype it says so in a message of its
// own, which the page keeps live (what it does now, a clock, the changes
// next in line); when it is done the same message says so, with its last
// words and how long it took, or plainly that it could not. Doodle takes no
// turn for it: it hears what Tinker did with the team's next words.

import { randomUUID } from "node:crypto";

import type { TinkerJob } from "@software-factory/core";

import type { CoachMessage } from "../../api.ts";
import type { Talk } from "../../coach/talk.ts";
import { failedNote, madeNote, type MadeReport } from "./made.ts";
import { lastWords } from "./making-words.ts";

type InChat = {
  talk: (id: string) => Talk;
  // The board moves to what Tinker made.
  point: (id: string, thing: string) => void;
  // A prototype's name on the board.
  nameOf: (id: string, key: string) => string;
};

export class TinkerInChat {
  private readonly on: InChat;
  // What Doodle has not heard yet, by exploration.
  private readonly news = new Map<string, string[]>();

  constructor(on: InChat) {
    this.on = on;
  }

  // Tinker starts on a prototype: a new message, or the one it had when it
  // was picked up again after a restart.
  started(id: string, key: string, change: string | undefined): void {
    const talk = this.on.talk(id);
    const text = change?.trim() ?? this.on.nameOf(id, key);
    const since = new Date().toISOString();
    const again = talk.rewrite(workingOn(key), (message) => ({
      ...message,
      job: { ...jobOf(message), since },
    }));
    if (again) return;
    talk.post({
      from: "tinker",
      text,
      job: {
        id: randomUUID().slice(0, 8),
        prototype: key,
        act: change ? "change" : "make",
        state: "working",
        since,
      },
    });
  }

  // A change asked while Tinker is on the prototype: next in line.
  queued(id: string, key: string, change: string): void {
    this.on.talk(id).rewrite(workingOn(key), (message) => {
      const job = jobOf(message);
      return {
        ...message,
        job: { ...job, next: [...(job.next ?? []), change.trim()] },
      };
    });
  }

  ready(id: string, key: string, made: MadeReport): void {
    const state = made.runs.page ? "done" : "down";
    this.ended(id, key, state, spokenOf(made.said));
    this.heard(id, madeNote(key, made));
    this.on.point(id, made.thing);
  }

  failed(id: string, key: string, why: string): void {
    this.ended(id, key, "failed", null);
    this.heard(id, failedNote(key, why));
  }

  // What Doodle hears of Tinker with its next turn (taken), as lines of its
  // prompt; none when there is nothing new.
  take(id: string): string[] {
    const words = this.news.get(id) ?? [];
    this.news.delete(id);
    return words;
  }

  // Doodle's turn failed: it hears it again next time.
  giveBack(id: string, words: string[]): void {
    for (const one of words.toReversed()) this.heard(id, one, true);
  }

  private heard(id: string, words: string, first = false): void {
    const before = this.news.get(id) ?? [];
    this.news.set(id, first ? [words, ...before] : [...before, words]);
  }

  // The message of Tinker's job on the prototype, over: how it went, its
  // last words (the words asked stay when it has none) and how long it took.
  private ended(
    id: string,
    key: string,
    state: TinkerJob["state"],
    said: string | null,
  ): void {
    const end = Date.now();
    const over = (message: CoachMessage): CoachMessage => {
      // What was next in line has its own message now.
      const { id: job, prototype, act, since } = jobOf(message);
      const seconds = Math.max(0, Math.round((end - Date.parse(since)) / 1000));
      return {
        ...message,
        text: said || message.text,
        job: { id: job, prototype, act, since, state, seconds },
      };
    };
    const talk = this.on.talk(id);
    if (talk.rewrite(workingOn(key), over)) return;
    // Its message is not there any more (a new conversation): a new one.
    const since = new Date(end).toISOString();
    const job: TinkerJob = {
      id: randomUUID().slice(0, 8),
      prototype: key,
      act: "change",
      state: "working",
      since,
    };
    talk.post(over({ from: "tinker", text: this.on.nameOf(id, key), job }));
  }
}

// Tinker's message about the prototype while it is at work on it.
function workingOn(key: string) {
  return (message: CoachMessage) =>
    message.from === "tinker" &&
    message.job?.prototype === key &&
    message.job.state === "working";
}

// Its job: every message `workingOn` picks has one.
function jobOf(message: CoachMessage): TinkerJob {
  return message.job as TinkerJob;
}

// Tinker's last words for the team: without the lines for the factory (the
// states it made, the page it opens on).
export function spokenOf(said: string): string {
  const spoken = said
    .split("\n")
    .filter((line) => !/^\W*(States|Opens at):/i.test(line.trim()))
    .join("\n");
  return lastWords(spoken);
}
