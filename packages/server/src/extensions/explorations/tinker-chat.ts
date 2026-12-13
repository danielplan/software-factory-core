// Doodle's builds in the exploration's chat. When it starts building a
// prototype it says so in a message of its own, which the page keeps live
// (what it does now, a clock, the changes next in line); when it is done
// the same message says so, with its last words and how long it took, or
// plainly that it could not. Once the build (and the Expert) are done,
// Doodle follows up with one short turn: a question, or that it is ready to
// hand off (after-build.ts). The messages are stored as from "tinker", the
// name of the helper who used to build them, so conversations saved before
// keep reading; the page shows them as Doodle's.

import { randomUUID } from "node:crypto";

import type { TinkerJob } from "@software-factory/core";

import type { CoachMessage } from "../../api.ts";
import type { Talk } from "../../coach/talk.ts";
import { failedNote, madeNote, type MadeReport } from "./made.ts";
import { lastWords } from "./making-words.ts";
import { ChatNews } from "./chat-news.ts";

type InChat = {
  talk: (id: string) => Talk;
  // The board moves to what Doodle built.
  point: (id: string, thing: string) => void;
  // A prototype's name on the board.
  nameOf: (id: string, key: string) => string;
};

export class TinkerInChat {
  private readonly on: InChat;
  // What Doodle has not heard yet.
  readonly news = new ChatNews();

  constructor(on: InChat) {
    this.on = on;
  }

  // Doodle starts building a prototype: a new message, or the one it had when it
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

  // A change asked while Doodle builds the prototype: next in line.
  queued(id: string, key: string, change: string): void {
    this.on.talk(id).rewrite(workingOn(key), (message) => {
      const job = jobOf(message);
      return {
        ...message,
        job: { ...job, next: [...(job.next ?? []), change.trim()] },
      };
    });
  }

  // Made or changed: what Doodle did (make or change), for who watches.
  ready(id: string, key: string, made: MadeReport): TinkerJob["act"] {
    const state = made.runs.page ? "done" : "down";
    const act = this.ended(id, key, state, spokenOf(made.said));
    this.news.add(id, madeNote(key, made));
    this.on.point(id, made.thing);
    return act;
  }

  failed(id: string, key: string, why: string): void {
    this.ended(id, key, "failed", null);
    this.news.add(id, failedNote(key, why));
  }

  // The message of Doodle's build of the prototype, over: how it went, its
  // last words (the words asked stay when it has none) and how long it
  // took; what the job was.
  private ended(
    id: string,
    key: string,
    state: TinkerJob["state"],
    said: string | null,
  ): TinkerJob["act"] {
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
    let act: TinkerJob["act"] = "change";
    const was = talk.rewrite(workingOn(key), (message) => {
      act = jobOf(message).act;
      return over(message);
    });
    if (was) return act;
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
    return act;
  }
}

// Doodle's build message about the prototype while it builds it.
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

// Doodle's last words for the team: without the lines for the factory (the
// states it made, the page it opens on) and for the build (its files and
// libraries, with the list under them).
export function spokenOf(said: string): string {
  const kept: string[] = [];
  let forBuild = false;
  for (const line of said.split("\n")) {
    const text = line.trim();
    if (/^\W*For the build:/i.test(text)) forBuild = true;
    else if (forBuild && !/^([-*]|\d+\.)\s/.test(text)) forBuild = false;
    if (!forBuild && !/^\W*(States|Opens at):/i.test(text)) kept.push(line);
  }
  return lastWords(kept.join("\n"));
}
