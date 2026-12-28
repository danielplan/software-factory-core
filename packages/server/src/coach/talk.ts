// A conversation with Claude Code about a map, as the setup coach and the
// idea coach hold it: what was said, the reply while it is written, what
// the coach is doing, why it could not answer, and the map it draws with
// its tools (setup-tools.ts) and the owner moves or takes cards off. One
// turn at a time.

import { randomUUID } from "node:crypto";

import {
  type Claude,
  type ClaudeResult,
  type DoingKind,
  doingOf,
  type Refusal,
  type RunOptions,
  type Stage,
  stageOf,
} from "@software-factory/core";

import type { ChangeDraft, CoachMessage, Draft } from "../api.ts";
import { Refused } from "../refused.ts";
import { draw, type Drawing, EMPTY, mapText } from "./map.ts";
import { KeptSteps } from "./kept-steps.ts";
import {
  changedMap,
  placed,
  plain,
  problemOf,
  ran,
  replyOf,
  settled,
  takenInto,
  toolServer,
  unmarked,
  withNotes,
} from "./talk-parts.ts";
import type { TurnRights } from "./turn-rights.ts";

export type { TurnRights };
export { problemOf };

// How far a turn got, from what Claude Code reported: it starts reading what
// it was given (0), goes on to learn how the product works when it reports
// reading or searching (1), and draws when it uses its drawing tool (2). A
// step is reached by a report, never by time.
export type Step = Stage;

export class Talk {
  readonly token = randomUUID();
  messages: CoachMessage[];
  map: Draft;
  writing: string | null = null;
  activity: string | null = null;
  // The kind of the last action it reported (what the page puts in words);
  // "start" until it reports one.
  doing: DoingKind | null = null;
  problem: string | null = null;
  // The step the turn is at (kept after the turn, so a stop shows where).
  step: Step = 0;
  private conversation: string;
  private started: boolean;
  // Words said while the coach answered that could not go into its turn:
  // answered right after it, with the turn's rights.
  private waiting: string[] = [];
  // The owner's words told to Claude Code in the turn, not taken in yet: in
  // `messages`, marked waiting, until it says it took them in.
  private told: (CoachMessage | null)[] = [];
  // What other members said while the coach answered: shown after its
  // answer, and kept after it once the turn is over.
  after: CoachMessage[] = [];
  private stopping = false;
  // Words shown as said that a Stop kept from starting: read next turn.
  private unread: string[] = [];
  // The turn has begun but waits for its rights: nothing runs yet.
  private preparing = false;
  private last: { spokenIn: string | undefined; rights: TurnRights } | null =
    null;
  private ownerChanged = false;
  // The owner stopped the last answer: the coach hears of it next turn.
  private wasStopped = false;
  toolsUrl = "";
  private claude: Claude;
  private cwd: string;
  private changed: () => void;
  private who: string;
  private onRefused: ((refused: Refusal[]) => void) | undefined;
  // Changes the answer a turn ends with before it is kept: Sprocket adds
  // the cards of what it did, also to an answer that failed or was empty.
  finish: (reply: string) => string = (reply) => reply;
  // The steps it takes, kept in its words (only when asked for).
  private kept: KeptSteps | null = null;

  constructor(options: {
    claude: Claude;
    cwd: string;
    onChange: () => void;
    // Who stops in the words of a failed turn ("The coach" by default).
    who?: string;
    // What the turn's permissions refused, when it did (a bug of the
    // factory's, never the team's to settle).
    onRefused?: (refused: Refusal[]) => void;
    // A conversation to go on with, kept from before; `started` when it is
    // known whether Claude Code has it (otherwise: once the coach answered).
    kept?: {
      conversation: string;
      messages: CoachMessage[];
      map: Draft;
      started?: boolean;
    };
  }) {
    this.claude = options.claude;
    this.cwd = options.cwd;
    this.changed = options.onChange;
    this.who = options.who ?? "The coach";
    this.onRefused = options.onRefused;
    this.conversation = options.kept?.conversation ?? randomUUID();
    // Going on with a conversation once the coach has answered in it.
    this.started =
      options.kept?.started ??
      options.kept?.messages.some((m) => m.from === "coach") ??
      false;
    this.messages = options.kept?.messages ?? [];
    this.map = options.kept?.map ?? EMPTY;
  }

  get working(): boolean {
    return this.writing !== null;
  }

  get id(): string {
    return this.conversation;
  }

  // The coach's words keep the steps it takes between them.
  keepSteps(isKept?: (about: string) => boolean): void {
    this.kept = new KeptSteps(isKept);
  }

  // Where the server answers the coach's tools, once it listens.
  serveToolsAt(url: string): void {
    this.toolsUrl = url;
  }

  // The coach's drawing on the map; what it did, and the map now.
  draw(drawing: Drawing, picture: (path: string) => string): string {
    const drawn = draw(this.map, drawing, picture);
    this.map = drawn.draft;
    this.changed();
    const done = drawn.said.length > 0 ? [...drawn.said, ""] : [];
    return [...done, mapText(this.map)].join("\n");
  }

  // The owner moved or took off a card: the coach hears of it with the next
  // message.
  ownerChange(change: ChangeDraft): void {
    this.map = changedMap(this.map, change);
    this.ownerChanged = true;
    this.changed();
  }

  // A message by another member of the conversation (the Expert, at work
  // beside the coach). While the coach answers it comes after the answer
  // being written, so the answer reads first.
  post(message: CoachMessage): void {
    if (this.working) this.after = [...this.after, message];
    else this.messages = [...this.messages, message];
    this.changed();
  }

  // The newest message `which` picks, changed; false when there is none.
  rewrite(
    which: (message: CoachMessage) => boolean,
    change: (message: CoachMessage) => CoachMessage,
  ): boolean {
    const list = this.after.some(which) ? this.after : this.messages;
    const at = list.findLastIndex(which);
    if (at < 0) return false;
    list[at] = change(list[at] as CoachMessage);
    this.changed();
    return true;
  }

  // The owner's words, shown as said. While the coach answers they steer
  // it: they go into its turn (or, when that cannot be, are answered right
  // after it), and null says there is no new turn to start. Until the coach
  // takes them in (`takenIn`) they wait, marked, under its answer. `more`
  // is added for the coach only (what they attached). Pictures stay with
  // their message; with them, the words may be left out.
  heard(text: string, more = "", pictures: string[] = []): string | null {
    const said = text.trim();
    if (!said && pictures.length === 0)
      throw new Refused("Say something first.");
    const message: CoachMessage = { from: "owner", text: said };
    if (pictures.length > 0) message.pictures = pictures;
    if (!this.working) {
      this.messages = [...this.messages, message];
      return said;
    }
    message.waiting = true;
    this.messages = [...this.messages, message];
    const steer = `${said}${more}`;
    if (this.claude.tell?.(this.conversation, steer)) this.told.push(message);
    else this.waiting.push(steer);
    this.changed();
    return null;
  }

  // Words for the coach alone, into the turn being answered (another member's
  // finding); false when they cannot go in.
  tellNote(words: string): boolean {
    if (!this.working || !this.claude.tell?.(this.conversation, words))
      return false;
    this.told.push(null);
    return true;
  }

  // The owner's last words taken back, when nothing came after them (the
  // answer failed), to say them again; null when there are none.
  takeBack(): string | null {
    const last = this.messages.at(-1);
    if (this.working || last?.from !== "owner") return null;
    this.messages = this.messages.slice(0, -1);
    this.changed();
    return last.text;
  }

  // The owner pressed Stop: the turn ends, what the coach had written so far
  // stays, and nothing said meanwhile is answered. False with no turn.
  stop(): boolean {
    if (!this.working) return false;
    this.stopping = true;
    this.waiting = [];
    this.told = [];
    // Nothing runs yet: the turn ends without starting.
    if (this.preparing) return true;
    if (this.claude.interrupt?.(this.conversation, "A person pressed Stop"))
      return true;
    this.stopping = false;
    return false;
  }

  // One turn: the prompt, with what the owner changed and the language they
  // spoke in, and what the turn may do. True when the coach answered. It is
  // working from the call on, also while the rights are still being got
  // ready (a promise): words said then go with this turn, and never start a
  // second one, which would close the first.
  async answer(
    text: string,
    spokenIn: string | undefined,
    rights: TurnRights | Promise<TurnRights>,
  ): Promise<boolean> {
    // What waited for this turn is answered in it.
    this.messages = this.messages.map(unmarked);
    this.writing = "";
    this.activity = null;
    this.doing = "start";
    this.problem = null;
    this.step = 0;
    this.kept?.start();
    this.changed();
    const result = await this.run(text, spokenIn, rights);
    this.ended(result);
    this.answerWaiting();
    return result.ok;
  }

  private async run(
    text: string,
    spokenIn: string | undefined,
    rights: TurnRights | Promise<TurnRights>,
  ): Promise<ClaudeResult> {
    // Rights at hand start the turn at once, so it can be told and stopped.
    let given: TurnRights;
    if (rights instanceof Promise) {
      this.preparing = true;
      given = await rights;
      this.preparing = false;
      // Stop was pressed before anything started.
      if (this.stopping) {
        if (this.messages.at(-1)?.from === "owner") this.unread.push(text);
        return { ok: false, text: "" };
      }
    } else given = rights;
    this.last = { spokenIn, rights: given };
    // What was said while getting ready goes with this turn.
    const said = [...this.unread.splice(0), text, ...this.waiting.splice(0)];
    this.messages = this.messages.map(unmarked);
    return await ran(
      this.claude,
      this.turn(said.join("\n\n"), spokenIn, given),
    );
  }

  // A turn over: its answer kept (or, stopped, what it wrote so far), or
  // why it failed.
  private ended(result: ClaudeResult): void {
    const stopped = this.stopping;
    this.stopping = false;
    this.wasStopped = stopped;
    const soFar = this.soFar();
    if (result.refused) this.onRefused?.(result.refused);
    this.keepConversation(result.ok, stopped);
    const reply = this.finish(replyOf(result, stopped, soFar, this.kept));
    if (reply)
      this.messages = placed(this.messages, { from: "coach", text: reply });
    // Words told that it never reported taking in were answered in its result,
    // without a word of when.
    this.messages = settled(this.messages, this.told, stopped);
    this.told = [];
    this.messages = [...this.messages, ...this.after];
    this.after = [];
    if (!result.ok && !stopped)
      this.problem = problemOf(result.error ?? "", this.who);
    this.writing = null;
    this.activity = null;
    this.doing = null;
    this.changed();
  }

  // Claude Code took in the first `count` of the words told: what the coach
  // wrote before is its answer so far, then the words, then what follows.
  private takenIn(count: number): void {
    const taken = this.told
      .splice(0, count)
      .filter((one): one is CoachMessage => one !== null);
    if (taken.length === 0) return;
    const before = this.soFar().trim();
    this.messages = takenInto(this.messages, taken, before);
    this.writing = "";
    this.kept?.start();
    this.changed();
  }

  // Whether Claude Code has the conversation to go on with: once a turn
  // answered, or was stopped after it got going (it wrote or worked); a
  // first turn that failed, or was stopped at once, starts afresh next time.
  private keepConversation(ok: boolean, stopped: boolean): void {
    const going = this.soFar() !== "" || this.activity !== null;
    this.started = this.started || ok || (stopped && going);
    if (!this.started) this.conversation = randomUUID();
  }

  // What the coach has written of its answer so far.
  private soFar(): string {
    return this.writing ?? "";
  }

  // What was said during the turn and could not join it: answered now, as
  // one message.
  private answerWaiting(): void {
    if (this.waiting.length === 0 || !this.last) return;
    const said = this.waiting.join("\n\n");
    this.waiting = [];
    void this.answer(said, this.last.spokenIn, this.last.rights);
  }

  private turn(
    text: string,
    spokenIn: string | undefined,
    rights: TurnRights,
  ): RunOptions {
    const prompt = withNotes(text, {
      stopped: this.wasStopped,
      ownerChanged: this.ownerChanged,
      spokenIn,
    });
    this.ownerChanged = false;
    this.wasStopped = false;
    return {
      agent: "support",
      cwd: this.cwd,
      prompt,
      ...rights,
      session: { id: this.conversation, resume: this.started },
      ...toolServer(this.toolsUrl, this.token),
      onText: (reply: string) => {
        this.writing = this.kept?.wrote(reply) ?? reply;
        this.changed();
      },
      onTakenIn: (count: number) => {
        this.takenIn(count);
      },
      onActivity: (line: string) => {
        const kind = doingOf(line);
        if (kind) {
          this.step = Math.max(this.step, stageOf(kind)) as Step;
          this.doing = kind;
        }
        const kept = this.kept?.took(line);
        if (kept) this.writing = kept;
        const shown = plain(line);
        if (shown) this.activity = shown;
        if (kind || shown || kept) this.changed();
      },
    };
  }
}
