// The conversation with the kobold about each exploration: the same talk
// the idea coach holds (coach/talk.ts), with one tool, `board`, that
// changes the exploration's board while it talks (board-tools.ts). What
// was said is kept in the exploration's conversation.md once each turn is
// over, with Claude Code's conversation id to go on with it.

import { randomUUID } from "node:crypto";

import type { Claude, KobbleStore, Refusal } from "@software-factory/core";

import { OPENING } from "./opening.ts";
import { doodleSeesProduct } from "./product-picture.ts";
import { InWindow, IN_WINDOW, ON_CANVAS, WINDOW_START } from "./in-window.ts";
import { doodleGuides, rightsFor, turnPrompt } from "./turn-prompt.ts";
import { type CardSources, cardTools } from "./talk-card.ts";

import { EMPTY } from "../../coach/map.ts";
import { Talk } from "../../coach/talk.ts";
import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";
import { boardText } from "./board-things.ts";
import type { BoardTools } from "./board-tools.ts";
import { addPage } from "./page-tool.ts";
import { handingOff } from "./hand-off-tool.ts";
import type { PageReading } from "./web-pages.ts";
import { PersonNews, takenIn } from "./person-news.ts";
import { inTalk, talkKept, type TalkView, viewOf } from "./talk-view.ts";
import { situationsNote } from "./making-words.ts";
import type { ExplorationWorlds } from "./worlds.ts";
import { inLanguage } from "../../language.ts";
import type { Makers } from "./makers.ts";
import { explorationOf, parkIdea, renameExploration } from "./actions.ts";
import { Asking } from "./asks.ts";
import { lookTokens } from "./design-words.ts";
import { boardActed, drawnLikeTheProduct, onTheBoard } from "./talk-things.ts";
import { broughtLine } from "./chat-pictures.ts";
import { ExpertInChat } from "./expert.ts";
import { ExpertDoes } from "./expert-does.ts";
import { type PointActs } from "./expert-acts.ts";
import { DoodleBrowsers, type StartBrowser } from "./doodle-browser.ts";
import { prototypeTool } from "./prototype-acts.ts";
import { type CardUpdate, cardUpdater } from "./card-update.ts";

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
  // Writes the card again from the conversation and the prototypes.
  private readonly updateCard: CardUpdate;
  constructor(options: TalksOptions) {
    this.options = options;
    this.updateCard = cardUpdater(options);
    this.browsers = new DoodleBrowsers(options.browser);
    this.asking = new Asking({ ...options, talk: (id) => this.talk(id) });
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

  // What the Expert's buttons need (expert-acts.ts).
  pointActs(): PointActs {
    return {
      ...this.options,
      talk: (id) => this.talk(id),
      news: this.expert.news,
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
    const talk = this.talk(id);
    // What changes the board or the plan comes before the question box.
    const before = () => {
      this.asking.notAfterAsk(id);
    };
    const prototypes = prototypeTool(id, {
      makers: () => this.makers(),
      expert: this.expert,
    });
    return {
      token: talk.token,
      world: { worlds: this.options.worlds, id },
      act: (act) => {
        before();
        const look = lookTokens(this.options.root ?? "", this.options.project);
        return this.act(id, drawnLikeTheProduct(act, look), "kobold").said;
      },
      look: () => this.look(id),
      point: (thing) => {
        onTheBoard(this.options.store(), id, thing);
        this.point(id, thing);
        return `Pointing at ${thing}.`;
      },
      prototype: prototypes,
      handOff: handingOff(
        () => this.options.store().board(id),
        (act) => this.act(id, act, "kobold"),
        ({ split }) => this.makers().handOff(id, split),
      ),
      rename: (words) => {
        renameExploration(this.options.store(), id, words);
        this.options.onChange();
        return this.look(id);
      },
      addIdea: (idea) => parkIdea(this.options, idea),
      addPage: (asked) => {
        before();
        return `${addPage({ ...this.options, store: this.options.store() }, id, asked)}\n\n${this.look(id)}`;
      },
      askExpert: (asked) => {
        this.expert.ask(id, asked);
        return "The Expert is looking; its one point lands in the chat as its own message in a minute or two, and you hear it with the team's next words. Say so in a few words; do not answer for it.";
      },
      ask: (asked) => this.asking.ask(id, asked),
      ...cardTools({ ...this.options, id, beforeAsk: before }),
    };
  }

  // A change to the board, by the kobold or a person; what it did and the
  // board now.
  act(
    id: string,
    act: Act,
    by: "kobold" | "person" | "expert",
  ): { said: string } {
    if (by === "kobold" && act.act === "choice")
      this.asking.noQuestionWaiting(id);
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

  private async answer(
    id: string,
    talk: Talk,
    said: string,
    spokenIn?: string,
  ): Promise<void> {
    const store = this.options.store();
    const news = this.news.take(id);
    const expert = this.expert.news.take(id);
    const cardBefore = JSON.stringify(store.card(id));
    const making = this.maker?.making(id) ?? [];
    const notStarting = this.maker?.notStarting?.(id) ?? [];
    const prompt = turnPrompt(
      store,
      id,
      said,
      { did: news.words, expert },
      {
        making,
        notStarting,
        situations: situationsNote(this.options.worlds.situationsOf(id)),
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
        [
          doodleGuides(),
          doodleSeesProduct(this.options.root ?? "", this.options.project),
          this.window.has(id) ? IN_WINDOW : ON_CANVAS,
        ].join("\n\n"),
      ),
    });
    await this.turnOver(id, talk, answered, cardBefore);
    if (answered) {
      if (takenIn(store, id, news.things)) this.options.onChange();
    } else {
      this.news.giveBack(id, news);
      this.expert.news.giveBack(id, expert);
    }
  }

  // What Doodle built in the turn is committed and checked, whether the turn
  // was answered, stopped or failed: what it made stays. A turn that changed
  // a prototype leaves the card in line with it: when Doodle did not write
  // the card in the turn, it is written now (card-update.ts). A change the
  // Expert asked for that Doodle did not build is over.
  private async turnOver(
    id: string,
    talk: Talk,
    answered: boolean,
    cardBefore: string,
  ): Promise<void> {
    const kept = await this.maker?.finish(id, {
      said: talk.messages.findLast((one) => one.from === "coach")?.text ?? "",
      problem: talk.problem,
    });
    if (
      (kept?.length ?? 0) > 0 &&
      JSON.stringify(this.options.store().card(id)) === cardBefore
    ) {
      // Never thrown at the turn: the hand-off writes the card again.
      await this.updateCard(id).catch(() => undefined);
      this.options.onChange();
    }
    this.does.prototypeDone(id, null, false);
    this.asking.turnEnded(id, answered);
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
