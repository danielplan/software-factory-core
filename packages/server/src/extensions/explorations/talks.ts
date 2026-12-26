// The conversation with the kobold about each exploration: the same talk
// the idea coach holds (coach/talk.ts), with one tool, `board`, that
// changes the exploration's board while it talks (board-tools.ts). What
// was said is kept in the exploration's conversation.md once each turn is
// over, with Claude Code's conversation id to go on with it.

import type { SendingOn } from "./last-read.ts";
import { randomUUID } from "node:crypto";

import type { Claude, KobbleStore, Refusal } from "@software-factory/core";

import { OPENING } from "./opening.ts";
import { InWindow, WINDOW_START } from "./in-window.ts";
import { ownPagesNow } from "./doodle-files.ts";
import { doodleInstructions, rightsFor, turnPrompt } from "./turn-prompt.ts";
import type { CardSources } from "./talk-card.ts";
import { boardToolsOf } from "./talk-tools-of.ts";

import { EMPTY } from "../../coach/map.ts";
import { Talk } from "../../coach/talk.ts";
import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";
import { boardText } from "./board-things.ts";
import type { BoardTools } from "./board-tools.ts";
import type { PageReading } from "./web-pages.ts";
import { PersonNews, takenIn } from "./person-news.ts";
import { inTalk, talkKept, type TalkView, viewOf } from "./talk-view.ts";
import { situationsNote } from "./making-words.ts";
import type { ExplorationWorlds } from "./worlds.ts";
import { inLanguage } from "../../language.ts";
import type { Makers } from "./makers.ts";
import { explorationOf } from "./actions.ts";
import { Asking } from "./asks.ts";
import { boardActed } from "./talk-things.ts";
import { broughtLine } from "./chat-pictures.ts";
import { ExpertInChat } from "./expert.ts";
import { ExpertDoes } from "./expert-does.ts";
import { type PointActs } from "./expert-acts.ts";
import { DoodleBrowsers, type StartBrowser } from "./doodle-browser.ts";
import { turnOver } from "./turn-over.ts";
import { sentBack } from "./states-held.ts";

// Where the board last moved to, and how often.
type Pointed = { thing: string; times: number };

type TalksOptions = {
  claude: Claude;
  project: string;
  // The factory's folder: its products, for the kobold's picture of them.
  root?: string;
  store: () => KobbleStore;
  // The made-up worlds the explorations' prototypes share.
  worlds: ExplorationWorlds;
  // A browser for the kobold to try the prototypes in; none: it only reads.
  browser?: StartBrowser;
  // What Doodle's permissions refused in a turn of this exploration.
  refused?: (id: string, refused: Refusal[]) => void;
  onChange: () => void;
} & CardSources &
  PageReading;

// What puts a new question to the team by being drawn: a table of ways, or a
// sketch with a control of its own (ways side by side are picked together).
const asksTheTeam = (act: Act) =>
  act.act === "choice" ||
  (act.act === "drawing" &&
    !act.way &&
    act.drawing.form === "html" &&
    act.drawing.interactive === true);

export class ExplorationTalks {
  private readonly talks = new Map<string, Talk>();
  private readonly pointed = new Map<string, Pointed>();
  // What people did on a board since the kobold last heard, by exploration.
  private readonly news = new PersonNews();
  private toolsUrl = "";
  private readonly options: TalksOptions;
  // The Expert, a member of each exploration's chat.
  readonly expert: ExpertInChat;
  // The Expert doing a point, once the team said Do it.
  readonly does: ExpertDoes;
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
    });
    this.expert = new ExpertInChat({
      ...options,
      root: options.root ?? "",
      talk: (id) => this.talk(id),
    });
    this.does = new ExpertDoes({
      ...options,
      talk: (id) => this.talk(id),
      news: this.expert.news,
      act: (id, act) => this.act(id, act, "expert").said,
      // The Expert's Do it on a change: Doodle builds it, as if the team
      // had asked.
      change: (id, prototype, change) => {
        this.sayNow(id, `Change prototype ${prototype}: ${change}`, []);
      },
    });
  }

  // What the read before a send needs (last-read.ts).
  sendingOn(): SendingOn {
    return {
      ...this.options,
      root: this.options.root ?? "",
      talk: (id) => this.talk(id),
      news: this.expert.news,
      thinking: (id, work) => this.expert.whileThinking(id, work),
    };
  }

  // What the Expert's buttons need (expert-acts.ts).
  pointActs(): PointActs {
    return {
      ...this.options,
      root: this.options.root ?? "",
      talk: (id) => this.talk(id),
      news: this.expert.news,
      thinking: (id, work) => this.expert.whileThinking(id, work),
      does: (id, point) => {
        void this.does.start(id, point).catch(() => undefined);
      },
    };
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
    // "@Expert …": the Expert answers; Doodle takes no turn for it.
    if (/@expert\b/i.test(text)) {
      const kept = pictures.length > 0 ? { pictures } : {};
      this.talk(id).post({ from: "owner", text: text.trim(), ...kept });
      this.expert.ask(id, text);
      return;
    }
    // Words to the team: the Expert's open question is answered.
    this.expert.asks.teamSaid(id);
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
        sending: this.sendingOn(),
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
  act(
    id: string,
    act: Act,
    by: "kobold" | "person" | "expert",
  ): { said: string } {
    if (by === "kobold" && asksTheTeam(act)) this.asking.noQuestionWaiting(id);
    const on = { store: this.options.store(), expert: this.expert };
    const done = boardActed({ ...on, maker: this.maker }, id, act, by);
    this.options.onChange();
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
      if (!answered || back.length === 0) return;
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
    const prompt = turnPrompt(
      store,
      id,
      said,
      { did: news.words, expert },
      {
        making: this.maker?.making(id) ?? [],
        notStarting: this.maker?.notStarting?.(id) ?? [],
        situations: situationsNote(this.options.worlds.situationsOf(id)),
        ourWay: ownPagesNow(this.options.root ?? ""),
        ...(spokenIn ? { spokenIn } : {}),
      },
    );
    const answered = await talk.answer(prompt, spokenIn, {
      ...rightsFor({
        root: this.options.root ?? "",
        project: this.options.project,
        exploration: id,
      }),
      ...(await this.browsers.rights(id)),
      instructions: inLanguage(
        doodleInstructions(this.options, this.window.has(id)),
      ),
    });
    await turnOver(
      {
        ...this.options,
        maker: this.maker,
        does: this.does,
        asking: this.asking,
      },
      { id, talk, answered },
    );
    if (answered) {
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
        if (talk.working) return;
        talkKept(this.options.store(), id, talk);
        this.expert.quiet(id);
      },
      kept: {
        conversation: kept.session ?? randomUUID(),
        started: kept.session !== null,
        messages: kept.messages.map(inTalk),
        map: EMPTY,
      },
    });
    talk.serveToolsAt(`${this.toolsUrl}/${id}`);
    talk.keepSteps();
    this.talks.set(id, talk);
    return talk;
  }

  // Every browser closed (the extension stops).
  close(): void {
    this.browsers.close();
  }
}
