// The cards on a GitHub board (a project), through the GitHub CLI: its items
// that are issues of the connected repository (and carry the factory's label,
// unless it takes in every card), each in the column of its Status field.

import type { Stage, StageMap } from "../../api.ts";
import { answer, type Cli, ownerOf } from "../../github-cli.ts";
import { Refused } from "../../refused.ts";
import type { Card, CardDetail, Cards, CardType } from "../../cards/cards.ts";
import { type Place, type Waiting, WAITING } from "./on-board.ts";
import { blockedBy, relationsOf } from "./relations.ts";
import { type Budget, cardOf, type Item, readProject } from "./items.ts";
import { limited } from "./limit.ts";
import { placeCard } from "./place.ts";
import { KeptComments } from "./kept-comments.ts";
import { type CardTexts, cardTexts } from "./card-texts.ts";
import { type Closing, removeCard, replaceCard, reopening } from "./closing.ts";
import { picturesReader } from "./read-pictures.ts";
import { type Adding, bringCard, createCard, type Made } from "./card-new.ts";
import {
  type Changing,
  close,
  keepWork,
  type Kept,
  markStuck,
  rewrite,
  setType,
  writePlan,
} from "./card-changes.ts";
import { moveCard, nowOf } from "./card-place.ts";
import { type Alone, type AloneIssue, showAlone } from "./card-alone.ts";
import { SeenBoard } from "./seen-board.ts";
import { detailOf, type IssueText } from "./issue-card.ts";

// The board as board.json keeps it.
export type GitHubBoard = {
  repository: string;
  board: number;
  label: string;
  stages: StageMap;
};

export function githubCards(
  cli: Cli,
  board: GitHubBoard,
  waiting: Waiting = WAITING,
  // The project's folder, where the pictures a card names are; none: the
  // cards' texts are written as they come.
  project?: string,
  // The board as last read, shared by everything that reads this board.
  seen: SeenBoard = new SeenBoard(),
): Cards {
  const cards = new GitHubCards(cli, board, waiting, project, seen);
  const kept = new KeptComments(cli, board.repository);
  return {
    list: () => cards.list(),
    allowance: () => cards.budget,
    show: (number, listed) => cards.show(number, listed),
    nowOf: (number) => cards.nowOf(number),
    move: (number, stage) => cards.move(number, stage),
    place: (number, after) => cards.place(number, after),
    comment: (number, text) => cards.comment(number, text),
    ...kept.asCards(),
    ...picturesReader(cli, board.repository, project),
    create: (title, body, stage, made) =>
      cards.create(title, body, stage, made),
    bring: (number) => cards.bring(number),
    writePlan: (number, plan) => cards.writePlan(number, plan),
    rewrite: (number, title, body) => cards.rewrite(number, title, body),
    keepWork: (number, kept, held) => cards.keepWork(number, kept, held),
    dependOn: (number, on) => cards.dependOn(number, on),
    replace: (number, by) => cards.replace(number, by),
    setType: (number, type) => cards.setType(number, type),
    markStuck: (number, stuck) => cards.markStuck(number, stuck),
    assign: (number) => cards.assign(number),
    unassign: (number) => cards.assign(number, false),
    remove: (number) => cards.remove(number),
    close: (number, why) => cards.close(number, why),
    reopen: async (number) => {
      await reopening(cli, board.repository, cards).reopen(number);
      seen.forget(number);
    },
  };
}

class GitHubCards {
  private readonly cli: Cli;
  private readonly board: GitHubBoard;
  private readonly owner: string;
  private readonly repo: string[];
  private readonly waiting: Waiting;
  // The items of the cards made here, by number: a board read right after
  // adding an issue may not list it yet (on-board.ts), so moving or linking
  // a card just made goes by the item GitHub answered with.
  private readonly added = new Map<number, Place>();
  // What GitHub still allows after the last list.
  budget: Budget | null = null;
  private readonly seen: SeenBoard;
  // The board being read for cards GitHub puts on none.
  private lookingUp: Promise<Card[]> | undefined;

  // Run in the project's folder, so the paths a text names are found.
  private gh = async (args: string[]) => {
    const where = this.folder ? { cwd: this.folder } : undefined;
    return answer(await this.cli.run(args, where));
  };
  private readonly folder: string | undefined;
  // What a card says, written with the pictures it names (card-texts.ts).
  private readonly written: CardTexts;

  constructor(
    cli: Cli,
    board: GitHubBoard,
    waiting: Waiting,
    folder: string | undefined,
    seen: SeenBoard,
  ) {
    this.seen = seen;
    this.folder = folder;
    this.written = cardTexts(this.gh, board.repository, folder);
    this.cli = cli;
    this.board = board;
    this.waiting = waiting;
    this.owner = ownerOf(board.repository);
    this.repo = ["--repo", board.repository];
  }

  async list(): Promise<Card[]> {
    const project = await this.project();
    this.budget = project.budget;
    return this.cardsOf(project.items);
  }

  async show(number: number, listed?: Card): Promise<CardDetail> {
    const card = listed ?? this.seen.card(number);
    if (!card) {
      const read = showAlone(this.alone, number);
      return await limited(this.cli, this.budget, read);
    }
    const [read, related] = await Promise.all([
      this.issue<IssueText>(number, "body,createdAt,author,comments"),
      relationsOf(this.cli, this.board.repository, number),
    ]);
    return detailOf(card, read, related);
  }

  // Where the card is right now; none when the board does not list it.
  async nowOf(number: number) {
    return await nowOf(this.onBoard, number);
  }

  async move(number: number, stage: Stage): Promise<void> {
    const made = this.added.get(number);
    await moveCard(this.onBoard, number, stage, made, () =>
      this.placeOf(number),
    );
  }

  private get alone(): Alone {
    return {
      cli: this.cli,
      board: this.board,
      seen: this.seen,
      issue: (number, fields) => this.issue<AloneIssue>(number, fields),
      readBoard: () => {
        this.lookingUp ??= this.list().finally(() => {
          this.lookingUp = undefined;
        });
        return this.lookingUp;
      },
    };
  }

  private get onBoard() {
    return { cli: this.cli, board: this.board, seen: this.seen };
  }

  async place(number: number, after: number | null): Promise<void> {
    const project = await this.project();
    await placeCard(this.cli, this.board, project, this.added, {
      number,
      after,
    });
  }

  async comment(number: number, text: string): Promise<void> {
    await this.written.comment(number, text);
  }

  // A new card in the stage asked for (the backlog unless said): the issue,
  // told to `made` at once, added to the board and put in its column.
  async create(
    title: string,
    body: string,
    stage: Stage = "backlog",
    made: Made = () => {},
  ): Promise<Card> {
    return await createCard(this.adding, { title, body, stage }, made);
  }

  async bring(number: number): Promise<{ url: string }> {
    return await bringCard(this.adding, number);
  }

  private get adding(): Adding {
    return {
      cli: this.cli,
      board: this.board,
      owner: this.owner,
      waiting: this.waiting,
      repo: this.repo,
      gh: this.gh,
      written: this.written,
      added: this.added,
      seen: this.seen,
      project: () => this.project(),
      listed: this.listed,
      issueUrl: async (number) =>
        (await this.issue<{ url: string }>(number, "url")).url,
    };
  }

  async writePlan(number: number, plan: string): Promise<void> {
    await writePlan(this.changes, number, plan);
  }

  async rewrite(number: number, title: string, body: string): Promise<void> {
    await rewrite(this.changes, number, title, body);
  }

  async close(number: number, why = "not-needed"): Promise<void> {
    await close(this.changes, number, why);
  }

  async keepWork(
    number: number,
    kept: Kept,
    held: string | null,
  ): Promise<void> {
    await keepWork(this.changes, number, kept, held);
  }

  async setType(number: number, type: CardType | null): Promise<void> {
    await setType(this.changes, number, type);
  }

  async markStuck(number: number, stuck: boolean): Promise<void> {
    await markStuck(this.changes, number, stuck);
  }

  // The account gh is signed in as, added to the issue's assignees (or,
  // with on false, taken off them).
  async assign(number: number, on = true): Promise<void> {
    const how = on ? "--add-assignee" : "--remove-assignee";
    await this.edit(number, [how, "@me"]);
  }

  private async edit(number: number, args: string[]): Promise<void> {
    await this.gh(["issue", "edit", String(number), ...this.repo, ...args]);
  }

  private get changes(): Changing {
    return {
      find: (number) => this.find(number),
      seen: this.seen,
      gh: this.gh,
      edit: (number, args) => this.edit(number, args),
      body: async (number) =>
        (await this.issue<{ body: string }>(number, "body")).body,
      written: this.written,
      repo: this.repo,
    };
  }

  // GitHub's "blocked by": the card waits for the other one (once).
  async dependOn(number: number, on: number): Promise<void> {
    if (number === on) throw new Refused("A card can't depend on itself.");
    await this.placeOf(number);
    await blockedBy(this.cli, this.board.repository, number, on);
    this.seen.change(number, (card) => ({
      waitsFor: [...new Set([...card.waitsFor, on])],
    }));
  }

  async replace(number: number, by: number): Promise<void> {
    await replaceCard(this.closing, number, by);
  }

  async remove(number: number): Promise<void> {
    const item = [String(this.board.board), "--owner", this.owner];
    this.seen.forget(number);
    await removeCard(this.closing, number, item);
  }

  private get closing(): Closing {
    return {
      find: (number) => this.find(number),
      comment: (number, text) => this.comment(number, text),
      close: (number) => this.close(number),
      gh: this.gh,
    };
  }

  // The card with that number, when the board lists it.
  private listed = async (number: number) =>
    (await this.list()).find((card) => card.number === number);

  // The card with that number, its item and the board.
  private async find(number: number) {
    const project = await this.project();
    this.cardsOf(project.items);
    for (const item of project.items) {
      const card = cardOf(item, this.board);
      if (card?.number === number) return { project, item, card };
    }
    throw new Refused(`There is no card #${String(number)} on the board.`);
  }

  // The board's cards, remembered as the board as last read.
  private cardsOf(items: Item[]): Card[] {
    const cards = items.flatMap((item) => cardOf(item, this.board) ?? []);
    this.seen.read(cards);
    return cards;
  }

  // Where the card is on the board: as the board lists it, or, for a card
  // made here that the board does not list yet, the item GitHub answered.
  private async placeOf(number: number): Promise<Place> {
    const just = this.added.get(number);
    if (just) return just;
    const { project, item } = await this.find(number);
    return { projectId: project.id, itemId: item.id };
  }

  private async issue<T>(number: number, fields: string): Promise<T> {
    return JSON.parse(
      await this.gh([
        "issue",
        "view",
        String(number),
        ...this.repo,
        "--json",
        fields,
      ]),
    ) as T;
  }

  // The board's id and its items, each with its column and issue.
  private project() {
    const read = readProject(this.gh.bind(this), this.owner, this.board.board);
    return limited(this.cli, this.budget, read);
  }
}
