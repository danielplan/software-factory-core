// The Expert in an exploration: it looks, and Doodle asks what it finds, in
// the Expert's name, one question at a time. It looks
//   - along, after each answered question and each new or changed drawing,
//     in the background, one look at a time, saying something only when
//     something would really go wrong;
//   - once over the whole plan, before what they'll get is first shown;
//   - when asked: by a person (under Not sure?, on a card, at a part of the
//     plan, or "@Expert"), or by Doodle (call_expert).
// A press adds no message in the person's name. What is found while a
// person writes still comes. Everything it finds is kept (expert-state.ts).

import {
  type Claude,
  type ExpertFinding,
  type KobbleStore,
} from "@software-factory/core";

import type { Talk } from "../../coach/talk.ts";
import { logged } from "../../kobble/logged-store.ts";
import { ChatNews } from "./chat-news.ts";
import type { Moment } from "./expert-prompt.ts";
import { review, type Review } from "./expert-review.ts";
import {
  expertStateOf,
  findingOf,
  keepFindings,
  saveExpertState,
  setFinding,
} from "./expert-state.ts";
import {
  type AskedBy,
  forDoodle,
  type Looking,
  type Found,
  lookingFor,
  thoughtOf,
} from "./expert-words.ts";

export type ExpertOn = {
  claude: Claude;
  project: string;
  root: string;
  store: () => KobbleStore;
  talk: (id: string) => Talk;
  onChange: () => void;
  // Words for Doodle now: into the answer it is writing, or as a short turn
  // of their own; never over a question that waits.
  deliver: (id: string, words: string) => void;
};

// How long a tool of Doodle's may wait for a look (it has 11 minutes).
const WAIT_MS = 10 * 60_000;

const SPOKE =
  "The team wrote while you waited: answer them. What the Expert finds you hear after that.";

export class ExpertInChat {
  private readonly on: ExpertOn;
  // What Doodle has not heard yet.
  readonly news = new ChatNews();
  private readonly looks = new Map<string, Looking[]>();
  // Waits that a person's words end.
  private readonly waiting = new Map<string, Set<() => void>>();
  // What is new and not looked at along, by exploration; a key is there
  // while a look along runs.
  private readonly along = new Map<string, string[]>();
  // What people are asking right now, so a second press starts nothing.
  private readonly asking = new Set<string>();
  // The one read of the whole plan, while it runs: whether it could look.
  private readonly reads = new Map<string, Promise<boolean>>();

  constructor(on: ExpertOn) {
    this.on = on;
  }

  thinking(id: string): boolean {
    return this.looking(id) !== null;
  }

  // Nothing is shown of a look once it is being sent: a yes is final.
  looking(id: string): Looking | null {
    if (!this.exploring(id)) return null;
    return this.looks.get(id)?.at(-1) ?? null;
  }

  personSpoke(id: string): void {
    for (const end of this.waiting.get(id) ?? []) end();
  }

  // Something new was decided or drawn: it looks in the background. While a
  // look runs, what comes waits for the next one, all of it together.
  lookAlong(id: string, about: string): void {
    if (!this.exploring(id)) return;
    const next = this.along.get(id);
    if (next) {
      next.push(about);
      return;
    }
    this.along.set(id, []);
    void this.follow(id, [about]);
  }

  private async follow(id: string, about: string[]): Promise<void> {
    try {
      const found = await this.kept(id, { kind: "along", about });
      if (found) this.tell(id, found.findings);
    } finally {
      const more = this.along.get(id) ?? [];
      if (more.length > 0 && this.exploring(id)) {
        this.along.set(id, []);
        void this.follow(id, more);
      } else this.along.delete(id);
    }
  }

  // Asked by a person. Under a question it says what it thinks, there; on a
  // card, the plan or in words it brings a question when there is something
  // to decide, and its box alone otherwise.
  async ask(id: string, asked: AskedBy): Promise<void> {
    // Pressed twice: one look answers both.
    const press = JSON.stringify([id, asked]);
    if (this.asking.has(press)) return;
    this.asking.add(press);
    try {
      await this.answerAsked(id, asked);
    } finally {
      this.asking.delete(press);
    }
  }

  private async answerAsked(id: string, asked: AskedBy): Promise<void> {
    const moment: Moment = {
      kind: "asked",
      by: "person",
      asked: asked.words.trim(),
    };
    const found = await this.shown(id, lookingFor(asked), () =>
      this.kept(id, moment, asked.ask ? "said" : "found"),
    );
    if (!this.exploring(id)) return;
    if (asked.ask) {
      this.note(id, asked.ask, found);
      return;
    }
    if (found && found.findings.length > 0) this.tell(id, found.findings);
    else this.say(id, asked, found);
  }

  // What it thinks of Doodle's question, kept with it; Doodle hears it with
  // the answer.
  private note(id: string, ask: string, found: Found): void {
    const note = thoughtOf(found);
    this.on.talk(id).rewrite(
      (one) => one.ask?.id === ask,
      (one) => ({
        ...one,
        ...(one.ask?.kind === "answers" ? { ask: { ...one.ask, note } } : {}),
      }),
    );
    if (note.what)
      this.news.add(
        id,
        `they asked the Expert about your question; under it, it said: ${note.what}`,
      );
    this.on.onChange();
  }

  private say(id: string, asked: AskedBy, found: Found): void {
    const note = thoughtOf(found);
    this.on.talk(id).post({ from: "expert", text: note.what, note });
    const about = asked.title ? ` about “${asked.title}”` : "";
    if (note.what)
      this.news.add(
        id,
        `they asked the Expert${about}; it said in the chat, and nothing is to be decided: ${note.what}`,
      );
  }

  // Doodle's call_expert: it waits for what is found, unless the person
  // writes meanwhile.
  async call(id: string, asked: string): Promise<string> {
    const work = this.shown(id, { kind: "talk" }, () =>
      this.kept(id, { kind: "asked", by: "kobold", asked: asked.trim() }),
    );
    const done = await this.waited(id, work);
    if (done === null) {
      void work.then((found) => {
        if (found) this.tell(id, found.findings);
      });
      return SPOKE;
    }
    const found = done.value;
    if (!found) return "The Expert could not look just now. Say so in a line.";
    if (found.findings.length > 0) return forDoodle(found.findings);
    return `The Expert looked: nothing to decide. ${found.say?.what ?? ""}`.trim();
  }

  // The one read of the whole plan, before what they'll get is first shown.
  // What to tell Doodle instead of showing it, or null when it shows: found
  // nothing, could not look, or it was read already.
  async readBeforeReady(id: string): Promise<string | null> {
    const store = this.on.store();
    let read = this.reads.get(id);
    if (!read) {
      const state = expertStateOf(store, id);
      if (state.read) return null;
      const at = new Date().toISOString();
      saveExpertState(store, id, { ...state, read: { at, ok: false } });
      read = this.shown(id, { kind: "plan" }, () =>
        this.kept(id, { kind: "read" }),
      )
        .then((found) => {
          if (found)
            saveExpertState(store, id, {
              ...expertStateOf(store, id),
              read: { at, ok: true },
            });
          return found !== null;
        })
        .finally(() => this.reads.delete(id));
      this.reads.set(id, read);
    }
    const done = await this.waited(id, read);
    if (done === null) {
      void read.then(() => {
        this.tell(id, this.untold(id));
      });
      return SPOKE;
    }
    const found = this.untold(id);
    return found.length > 0 ? forDoodle(found) : null;
  }

  // Doodle shows what they'll get: what it settled itself, and the rest is
  // left to the builder. How many, once the plan was read.
  ready(
    id: string,
    settled: { finding: string; how: string }[],
  ): { left: number } | undefined {
    const store = this.on.store();
    // What the team left to the builder stays left, whatever Doodle says.
    for (const one of settled)
      if (findingOf(store, id, one.finding)?.state !== "left")
        setFinding(store, id, one.finding, { state: "settled", how: one.how });
    for (const one of this.untold(id))
      setFinding(store, id, one.id, { state: "left" });
    const state = expertStateOf(store, id);
    if (!state.read?.ok) return undefined;
    return {
      left: state.findings.filter((one) => one.state === "left").length,
    };
  }

  private untold(id: string): ExpertFinding[] {
    return expertStateOf(this.on.store(), id).findings.filter(
      (one) => one.state === "found",
    );
  }

  // A look, its findings kept (as `state`); null when it could not look.
  private async kept(
    id: string,
    moment: Moment,
    state: "found" | "said" = "found",
  ): Promise<Found> {
    if (!this.exploring(id)) return null;
    let found: Review;
    try {
      found = await review(this.on, { id, moment });
    } catch (error) {
      logged(this.on.store(), id, () => [
        { event: "expert-review-failed", why: String(error) },
      ]);
      return null;
    }
    if (!found || !this.exploring(id)) return null;
    const findings = keepFindings(
      this.on.store(),
      id,
      found.findings.map((one) => ({ ...one, state })),
    );
    return { findings, say: found.say };
  }

  private tell(id: string, findings: ExpertFinding[]): void {
    if (findings.length > 0 && this.exploring(id))
      this.on.deliver(id, `the Expert found something. ${forDoodle(findings)}`);
  }

  private exploring(id: string): boolean {
    const one = this.on.store().get("explorations", id);
    return one?.status === "exploring" && one.handOff?.state !== "sending";
  }

  private async shown<T>(
    id: string,
    looking: Looking,
    work: () => Promise<T>,
  ): Promise<T> {
    this.looks.set(id, [...(this.looks.get(id) ?? []), looking]);
    this.on.onChange();
    try {
      return await work();
    } finally {
      this.looks.set(
        id,
        (this.looks.get(id) ?? []).filter((one) => one !== looking),
      );
      this.on.onChange();
    }
  }

  // What the work came to, or null once the person wrote (or it takes
  // longer than a tool may).
  private async waited<T>(
    id: string,
    work: Promise<T>,
  ): Promise<{ value: T } | null> {
    const ends = this.waiting.get(id) ?? new Set();
    this.waiting.set(id, ends);
    let end = () => {};
    const spoke = new Promise<null>((resolve) => {
      end = () => {
        resolve(null);
      };
    });
    ends.add(end);
    const late = setTimeout(end, WAIT_MS);
    late.unref();
    try {
      return await Promise.race([work.then((value) => ({ value })), spoke]);
    } finally {
      clearTimeout(late);
      ends.delete(end);
    }
  }
}
