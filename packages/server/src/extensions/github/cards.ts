// The cards on a GitHub board (a project), through the GitHub CLI: its items
// that are issues of the connected repository (and carry the factory's label,
// unless it takes in every card), each in the column of its Status field.

import { withKept } from "@software-factory/core";

import type { Stage, StageMap } from "../../api.ts";
import { answer, type Cli, ownerOf } from "../../github-cli.ts";
import { Refused } from "../../refused.ts";
import type { Card, CardDetail, Cards, CardType } from "../../cards/cards.ts";
import {
  addToBoard,
  type Place,
  putAfter,
  putInColumn,
  type Waiting,
  WAITING,
} from "./on-board.ts";
import { blockedBy, relationsOf } from "./relations.ts";
import { type Budget, cardOf, readProject } from "./items.ts";
import { limited } from "./limit.ts";
import { KeptComments } from "./kept-comments.ts";
import { type CardTexts, cardTexts } from "./card-texts.ts";
import { type Closing, removeCard, replaceCard } from "./closing.ts";
import { picturesReader } from "./read-pictures.ts";
import {
  heldArgs,
  labelArgs,
  stuckArgs,
  typeEdit,
  withPlan,
} from "../../cards/cards.ts";
import {
  detailOf,
  type Issue,
  ISSUE_FIELDS,
  type IssueText,
  offBoard,
} from "./issue-card.ts";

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
): Cards {
  const cards = new GitHubCards(cli, board, waiting, project);
  const kept = new KeptComments(cli, board.repository);
  return {
    list: () => cards.list(),
    allowance: () => cards.budget,
    show: (number, listed) => cards.show(number, listed),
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
  ) {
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
    return project.items.flatMap((item) => cardOf(item, this.board) ?? []);
  }

  async show(number: number, listed?: Card): Promise<CardDetail> {
    const card = listed ?? (await this.onBoardOrIssue(number));
    const read = await this.issue<IssueText>(number, "body,comments");
    const related = await relationsOf(this.cli, this.board.repository, number);
    return detailOf(card, read, related);
  }

  async move(number: number, stage: Stage): Promise<void> {
    const { projectId, itemId } = await this.placeOf(number);
    await this.setColumn(projectId, itemId, stage);
  }

  async place(number: number, after: number | null): Promise<void> {
    // Both items from one reading of the board.
    const { id, items } = await this.project();
    const itemOf = (one: number) => {
      const found = items.find((i) => cardOf(i, this.board)?.number === one);
      const itemId = this.added.get(one)?.itemId ?? found?.id;
      if (itemId) return itemId;
      throw new Refused(`There is no card #${String(one)} on the board.`);
    };
    const at = { projectId: id, itemId: itemOf(number) };
    await putAfter(this.cli, at, after === null ? null : itemOf(after));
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
    made: (issue: { number: number; url: string }) => void = () => {},
  ): Promise<Card> {
    const label = this.board.label === "*" ? [] : ["--label", this.board.label];
    const url = (
      await this.gh([
        "issue",
        "create",
        ...this.repo,
        "--title",
        title,
        "--body",
        body,
        ...label,
      ])
    ).trim();
    const number = Number(/\/issues\/(\d+)/.exec(url)?.[1]);
    made({ number, url });
    await this.written.body(number, body);
    const place = await this.addToBoard(number, url);
    this.added.set(number, place);
    await this.setColumn(place.projectId, place.itemId, stage);
    return {
      number,
      title,
      stage,
      column: this.board.stages[stage],
      url,
      labels: label.slice(1),
      closed: false,
      waitsFor: [],
    };
  }

  // An issue made earlier, to be a card: already on the board, or added now
  // and remembered by its item, as a card made here is (a board read right
  // after may not list it yet).
  async bring(number: number): Promise<{ url: string }> {
    const known = this.added.has(number);
    const listed = known ? undefined : await this.listed(number);
    if (listed) return { url: listed.url };
    const { url } = await this.issue<{ url: string }>(number, "url");
    if (!known) this.added.set(number, await this.addToBoard(number, url));
    return { url };
  }

  // The issue put on the board, its item found there (on-board.ts).
  private addToBoard(number: number, url: string) {
    const on = {
      owner: this.owner,
      board: this.board.board,
      waiting: this.waiting,
    };
    return addToBoard(this.cli, on, { number, url }, async () => {
      const project = await this.project();
      const item = project.items.find(
        (one) => cardOf(one, this.board)?.number === number,
      );
      return { projectId: project.id, itemId: item?.id ?? null };
    });
  }

  async writePlan(number: number, plan: string): Promise<void> {
    await this.editBody(number, (body) => withPlan(body, plan));
    const { body } = await this.issue<{ body: string }>(number, "body");
    await this.written.body(number, body);
  }

  // A new title and text for the card, in place of its own.
  async rewrite(number: number, title: string, body: string): Promise<void> {
    await this.edit(number, ["--title", title, "--body", body]);
    await this.written.body(number, body);
  }

  // The card's text, changed by `change`, written back when it differs.
  private async editBody(
    number: number,
    change: (body: string) => string,
  ): Promise<void> {
    const { body } = await this.issue<{ body: string }>(number, "body");
    const written = change(body);
    if (written !== body) await this.edit(number, ["--body", written]);
  }

  private async edit(number: number, args: string[]): Promise<void> {
    await this.gh(["issue", "edit", String(number), ...this.repo, ...args]);
  }

  // Closed on GitHub: not planned, or done already (completed).
  async close(number: number, why = "not-needed"): Promise<void> {
    const reason = ["--reason", why === "done" ? "completed" : "not planned"];
    await this.gh(["issue", "close", String(number), ...this.repo, ...reason]);
  }

  // The card's piece of work: what it keeps in its text, and the label of the
  // team's stage that holds it.
  async keepWork(
    number: number,
    kept: Parameters<typeof withKept>[1],
    held: string | null,
  ): Promise<void> {
    const { card } = await this.find(number);
    await this.editBody(number, (body) => withKept(body, kept));
    for (const args of heldArgs(number, card.labels, held, this.repo))
      await this.gh(args);
  }

  // The card's type as a label (made when GitHub has none of that name);
  // its other type labels come off.
  async setType(number: number, type: CardType | null): Promise<void> {
    const { card } = await this.find(number);
    if (type) await this.gh(labelArgs(type, this.repo));
    const edit = typeEdit(card.labels, type);
    if (edit.length > 0) await this.edit(number, edit);
  }

  // The stuck mark as a label (made when GitHub has none of that name).
  async markStuck(number: number, stuck: boolean): Promise<void> {
    const { card } = await this.find(number);
    for (const args of stuckArgs(number, card.labels, stuck, this.repo))
      await this.gh(args);
  }

  // The account gh is signed in as, added to the issue's assignees (or,
  // with on false, taken off them).
  async assign(number: number, on = true): Promise<void> {
    const how = on ? "--add-assignee" : "--remove-assignee";
    await this.edit(number, [how, "@me"]);
  }

  // GitHub's "blocked by": the card waits for the other one (once).
  async dependOn(number: number, on: number): Promise<void> {
    if (number === on) throw new Refused("A card can't depend on itself.");
    await this.placeOf(number);
    await blockedBy(this.cli, this.board.repository, number, on);
  }

  async replace(number: number, by: number): Promise<void> {
    await replaceCard(this.closing, number, by);
  }

  async remove(number: number): Promise<void> {
    const item = [String(this.board.board), "--owner", this.owner];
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

  // The card with that number as the board lists it, or, when the board no
  // longer lists it (a card closed, or merged into another, whose text still
  // holds what was agreed), the issue itself, outside every column.
  private async onBoardOrIssue(number: number): Promise<Card> {
    try {
      return (await this.find(number)).card;
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      return offBoard(
        number,
        await this.issue<Issue>(number, ISSUE_FIELDS).catch(() => {
          throw error;
        }),
      );
    }
  }

  // The card with that number, when the board lists it.
  private listed = async (number: number) =>
    (await this.list()).find((card) => card.number === number);

  // The card with that number, its item and the board.
  private async find(number: number) {
    const project = await this.project();
    for (const item of project.items) {
      const card = cardOf(item, this.board);
      if (card?.number === number) return { project, item, card };
    }
    throw new Refused(`There is no card #${String(number)} on the board.`);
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

  // Puts the item in the column of the stage, as board.json matches them.
  private setColumn(projectId: string, itemId: string, stage: Stage) {
    const { board, stages } = this.board;
    return putInColumn(
      this.cli,
      { owner: this.owner, board, column: stages[stage], stage },
      { projectId, itemId },
    );
  }
}
