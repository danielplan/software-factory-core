// The conversation with the kobold about each exploration: the same talk
// the idea coach holds (coach/talk.ts), with one tool, `board`, that
// changes the exploration's board while it talks (board-tools.ts). What
// was said is kept in the exploration's conversation.md once each turn is
// over, with Claude Code's conversation id to go on with it.

import { randomUUID } from "node:crypto";

import { OPENING } from "./opening.ts";
import type { TalksOptions } from "./talks-options.ts";
import { InWindow, WINDOW_START } from "./in-window.ts";
import { ownPagesNow } from "./doodle-files.ts";
import { doodleInstructions, doodleRights, turnPrompt } from "./turn-prompt.ts";
import { boardToolsOf } from "./talk-tools-of.ts";

import { EMPTY } from "../../coach/map.ts";
import { Talk } from "../../coach/talk.ts";
import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";
import { boardText } from "./board-things.ts";
import { waitingSketches } from "./drawings.ts";
import type { BoardTools } from "./board-tools.ts";
import { PersonNews, takenIn } from "./person-news.ts";
import {
  inTalk,
  saidLogger,
  talkKept,
  type TalkView,
  viewOf,
} from "./talk-view.ts";
import { situationsNote } from "./making-words.ts";
import { inLanguage } from "../../language.ts";
import type { Makers } from "./makers.ts";
import { explorationOf } from "./actions.ts";
import { Asking } from "./asks.ts";
import { asksTheTeam, boardActed } from "./talk-things.ts";
import { broughtLine } from "./chat-pictures.ts";
import { ExpertInChat } from "./expert.ts";
import { keptFile } from "../../memory/agents.ts";
import { forget, memoryInTurn } from "./memory-lines.ts";
import { DoodleBrowsers } from "./doodle-browser.ts";
import { turnOver } from "./turn-over.ts";
import { sentBack } from "./states-held.ts";

// Where the board last moved to, and how often.
type Pointed = { thing: string; times: number };

export class ExplorationTalks {
  private readonly talks = new Map<string, Talk>();
  private readonly pointed = new Map<string, Pointed>();
  // What people did on a board since the kobold last heard, by exploration.
  private readonly news = new PersonNews();
  private toolsUrl = "";
  // Tells the usage log what is said while a turn runs.
  private readonly logSaid = saidLogger(() => this.options.store());
  private readonly options: TalksOptions;
  // Where the Expert found something Doodle has not had a turn for.
  private readonly due = new Set<string>();
  // The Expert, who looks along and is asked (expert.ts).
  readonly expert: ExpertInChat;
  // Doodle's quick questions in the chat, asked and answered (asks.ts).
  readonly asking: Asking;
  // The explorations planned in Sprocket's window (in-window.ts).
  readonly window = new InWindow();
  // The kobold's browser in each exploration (doodle-browser.ts).
  private readonly browsers: DoodleBrowsers;
  constructor(options: TalksOptions) {
    this.options = options;
    this.browsers = new DoodleBrowsers(options.browser);
    this.asking = new Asking({
      ...options,
      talk: (id) => this.talk(id),
      point: (id, thing) => {
        this.point(id, thing);
      },
      decided: (id, about) => {
        this.expert.lookAlong(id, about);
      },
      ready: (id, settled) => this.expert.ready(id, settled),
    });
    this.expert = new ExpertInChat({
      ...options,
      root: options.root ?? "",
      talk: (id) => this.talk(id),
      deliver: (id, words) => {
        this.deliver(id, words);
      },
    });
  }

  // Words for Doodle now, from the Expert: into the answer it is writing, or
  // as a short turn of their own once it is done. A question that waits is
  // never replaced: the words then come with its answer.
  private deliver(id: string, words: string): void {
    const talk = this.talk(id);
    const waits = this.questionWaits(id);
    if (!waits && talk.working && talk.tellNote(words)) return;
    this.expert.news.add(id, words);
    if (waits) return;
    this.due.add(id);
    if (!talk.working) void this.tellDue(id, talk);
  }

  private questionWaits(id: string): boolean {
    return (
      this.asking.waiting(id) ||
      this.asking.open(id) !== undefined ||
      waitingSketches(this.options.store().board(id))[0] !== undefined
    );
  }

  // The turn of its own for what the Expert found.
  private async tellDue(id: string, talk: Talk): Promise<void> {
    if (talk.working || this.questionWaits(id) || !this.due.delete(id)) return;
    await this.answer(id, talk, "(The Expert has something for you, below.)");
  }

  // Where the server answers each exploration's tools (its id is added).
  serveToolsAt(url: string): void {
    this.toolsUrl = url;
    for (const [id, talk] of this.talks) talk.serveToolsAt(`${url}/${id}`);
  }

  view(id: string): TalkView {
    return viewOf(
      this.talks.get(id),
      this.options.store().conversation(id).messages,
      this.pointed.get(id) ?? null,
    );
  }

  // The board moves to a thing (the kobold points at it, or it built it).
  point(id: string, thing: string): void {
    const times = (this.pointed.get(id)?.times ?? 0) + 1;
    this.pointed.set(id, { thing, times });
    this.options.onChange();
  }

  // How the kobold starts on a prototype's copy (the exploration's
  // prototypes, set once both exist).
  private maker: Makers | null = null;

  makeWith(maker: Makers): void {
    this.maker = maker;
  }

  private makers(): Makers {
    if (!this.maker) throw new Refused("Prototypes cannot be made here.");
    return this.maker;
  }

  // Forget it on a line Doodle remembered; Doodle hears so.
  forget(id: string, asked: { path: string; line: string }): void {
    this.personDid(id, forget(this.options, this.talk(id), asked));
  }

  // `things`: what they put on the board by it, taken in once heard.
  personDid(id: string, words: string, things: string[] = []): void {
    this.news.add(id, words, things);
  }

  // Something a person put on the board that the kobold hears at once, said
  // as their own words; it is taken in once the kobold has answered. While
  // it is still answering, it hears it with the next words.
  sayNow(id: string, words: string, things: string[]): void {
    this.news.hold(id, things);
    void this.say(id, words).catch(() => {
      this.personDid(id, `said: ${words}`);
    });
  }

  // A person's words, with the things they attached from the board; the
  // kobold answers with the board in front of it.
  async say(
    id: string,
    text: string,
    attached: string[] = [],
    spokenIn?: string,
    pictures: string[] = [],
  ): Promise<void> {
    const more = broughtLine(this.options.store(), id, attached, pictures);
    this.expert.personSpoke(id);
    // "@Expert …": the Expert answers; Doodle takes no turn for it.
    if (/@expert\b/i.test(text)) {
      const kept = pictures.length > 0 ? { pictures } : {};
      this.talk(id).post({ from: "owner", text: text.trim(), ...kept });
      void this.expert.ask(id, { words: text });
      return;
    }
    const said = this.talk(id).heard(text, more, pictures);
    if (said === null) return; // it joined the answer being written
    await this.answer(id, this.talk(id), `${said}${more}`, spokenIn);
  }

  // The kobold's first look, when the exploration starts.
  async begin(id: string): Promise<void> {
    const talk = this.talk(id);
    if (talk.working || talk.messages.length > 0) return;
    // A new idea of the team's: the kobold waits for their first words.
    if (!this.options.store().get("explorations", id)?.idea) return;
    await this.answer(id, talk, this.window.has(id) ? WINDOW_START : OPENING);
  }

  tools(id: string): BoardTools {
    return boardToolsOf(
      {
        options: this.options,
        talk: this.talk(id),
        asking: this.asking,
        expert: this.expert,
        makers: () => this.makers(),
        act: (act) => this.act(id, act, "kobold"),
        look: () => this.look(id),
        point: (thing) => {
          this.point(id, thing);
        },
      },
      id,
    );
  }

  // A change to the board, by the kobold or a person; what it did and the
  // board now.
  act(id: string, act: Act, by: "kobold" | "person"): { said: string } {
    if (by === "kobold" && asksTheTeam(act)) this.asking.noQuestionWaiting(id);
    const on = { store: this.options.store() };
    const done = boardActed({ ...on, maker: this.maker }, id, act, by);
    this.options.onChange();
    if (by === "kobold" && (act.act === "drawing" || act.act === "choice"))
      this.expert.lookAlong(id, "a drawing on the board is new or changed");
    return { said: `${done}\n\n${this.look(id)}` };
  }

  private look(id: string): string {
    const store = this.options.store();
    const exploration = explorationOf(store, id);
    return boardText(exploration, store.board(id));
  }

  // Doodle answers; and while the factory finds the states of what it built
  // wrong (states-held.ts), it goes back to them as a turn of its own, as
  // often as the factory sends it (a few times at most). A turn the team
  // stopped sends nobody back.
  private async answer(
    id: string,
    talk: Talk,
    said: string,
    spokenIn?: string,
  ): Promise<void> {
    let words = said;
    let tongue = spokenIn;
    for (;;) {
      const answered = await this.oneTurn(id, talk, words, tongue);
      const back = this.maker?.sentBack(id) ?? [];
      if (!answered) this.maker?.stopped(id);
      if (!answered || back.length === 0) {
        if (answered) await this.tellDue(id, talk);
        return;
      }
      words = sentBack(back);
      tongue = undefined;
    }
  }

  // One turn of Doodle's, and what follows it; whether it was answered.
  private async oneTurn(
    id: string,
    talk: Talk,
    said: string,
    spokenIn?: string,
  ): Promise<boolean> {
    const store = this.options.store();
    const news = this.news.take(id);
    const expert = this.expert.news.take(id);
    this.due.delete(id);
    const memory = memoryInTurn(this.options.project, talk);
    const prompt = turnPrompt(
      store,
      id,
      said,
      { did: news.words, expert, open: this.asking.open(id) },
      {
        making: this.maker?.making(id) ?? [],
        notStarting: this.maker?.notStarting?.(id) ?? [],
        situations: situationsNote(this.options.worlds.situationsOf(id)),
        ourWay: [...ownPagesNow(this.options.root ?? ""), ...memory.words],
        ...(spokenIn ? { spokenIn } : {}),
      },
    );
    // Not awaited here: the talk is working from this call on.
    const answered = await talk.answer(
      prompt,
      spokenIn,
      this.browsers.rights(id, {
        ...doodleRights({
          root: this.options.root ?? "",
          project: this.options.project,
          exploration: id,
        }),
        instructions: inLanguage(
          doodleInstructions(this.options, this.window.has(id)),
        ),
      }),
    );
    await turnOver(
      { maker: this.maker, asking: this.asking },
      { id, talk, answered },
    );
    if (answered) {
      memory.say();
      if (takenIn(store, id, news.things)) this.options.onChange();
    } else {
      this.news.giveBack(id, news);
      this.expert.news.giveBack(id, expert);
    }
    return answered;
  }

  // The conversation about an exploration (its Stop, for one).
  talk(id: string): Talk {
    const known = this.talks.get(id);
    if (known) return known;
    const store = this.options.store();
    if (!store.get("explorations", id))
      throw new Refused(`There is no exploration “${id}”.`);
    const kept = store.conversation(id);
    const talk: Talk = new Talk({
      claude: this.options.claude,
      cwd: this.options.project,
      who: "The explorer",
      onRefused: (refused) => this.options.refused?.(id, refused),
      onChange: () => {
        this.options.onChange();
        if (talk.working) {
          this.logSaid(id, talk);
          return;
        }
        talkKept(this.options.store(), id, talk);
        // Also after a turn the talk took by itself.
        setImmediate(() => void this.tellDue(id, talk));
      },
      kept: {
        conversation: kept.session ?? randomUUID(),
        started: kept.session !== null,
        messages: kept.messages.map(inTalk),
        map: EMPTY,
      },
    });
    talk.serveToolsAt(`${this.toolsUrl}/${id}`);
    talk.keepSteps(keptFile(this.options.project));
    this.talks.set(id, talk);
    return talk;
  }

  // Every browser closed (the extension stops).
  close(): void {
    this.browsers.close();
  }
}
