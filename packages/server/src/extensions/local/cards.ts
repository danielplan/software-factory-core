// The cards of a board kept on this computer: one record each in the
// factory's records store (cards/12.json), in the factory's own stages as
// its columns. What a GitHub board keeps in an issue (its text, comments,
// labels, "blocked by") a local card keeps in its record.

import { userInfo } from "node:os";

import {
  type KobbleStore,
  type LocalCard,
  stageLabel,
  withKept,
  keptIn,
} from "@software-factory/core";

import type { Stage } from "../../api.ts";
import {
  type Card,
  type CardDetail,
  type Cards,
  type CardType,
  CARD_TYPES,
  planOf,
  STUCK_LABEL,
  typeLabel,
  withPlan,
} from "../../cards/cards.ts";
import { STAGE_COLUMNS } from "../../connect/stages.ts";
import { Refused } from "../../refused.ts";
import { inBoardOrder, placeRecord } from "./order.ts";

// The address of a card on the page: the Factory's board, the card open.
export const cardUrl = (number: number) => `/factory?card=${String(number)}`;

// Each answers as a promise, a refusal too.
const later =
  <A extends unknown[], T>(act: (...args: A) => T) =>
  async (...args: A): Promise<T> =>
    await Promise.resolve().then(() => act(...args));

export function localCards(store: () => KobbleStore): Cards {
  const cards = new LocalCards(store);
  return {
    list: later(() => cards.list()),
    show: later((number: number) => cards.show(number)),
    move: later(cards.move.bind(cards)),
    place: later(cards.place.bind(cards)),
    comment: later((number: number, text: string) => {
      cards.comment(number, text);
    }),
    keepComment: later(cards.keepComment.bind(cards)),
    create: later(
      (
        title: string,
        body: string,
        stage?: Stage,
        made?: (issue: { number: number; url: string }) => void,
      ) => cards.create(title, body, stage, made),
    ),
    bring: later((number: number) => cards.bring(number)),
    addLabels: later((number: number, labels: string[]) => {
      cards.addLabels(number, labels);
    }),
    removeLabels: later((number: number, labels: string[]) => {
      cards.removeLabels(number, labels);
    }),
    writePlan: later((number: number, plan: string) => {
      cards.writePlan(number, plan);
    }),
    rewrite: later((number: number, title: string, body: string) => {
      cards.rewrite(number, title, body);
    }),
    keepWork: later(
      (
        number: number,
        kept: Parameters<typeof withKept>[1],
        held: string | null,
      ) => {
        cards.keepWork(number, kept, held);
      },
    ),
    dependOn: later((number: number, on: number) => {
      cards.dependOn(number, on);
    }),
    replace: later((number: number, by: number) => {
      cards.replace(number, by);
    }),
    setType: later((number: number, type: CardType | null) => {
      cards.setType(number, type);
    }),
    markStuck: later((number: number, stuck: boolean) => {
      cards.markStuck(number, stuck);
    }),
    reopen: later(cards.reopen.bind(cards)),
    remove: later((number: number) => {
      cards.remove(number);
    }),
    close: later(cards.close.bind(cards)),
  };
}

export class LocalCards {
  private readonly store: () => KobbleStore;

  constructor(store: () => KobbleStore) {
    this.store = store;
  }

  list(): Card[] {
    return this.records()
      .filter((one) => one.onBoard)
      .map((one) => this.cardOf(one));
  }

  show(number: number): CardDetail {
    const record = this.find(number);
    const all = this.records().filter((one) => one.onBoard);
    const related = (one: LocalCard) => ({
      number: one.number,
      title: one.title,
      closed: one.closed,
    });
    return {
      ...this.cardOf(record),
      body: record.body,
      agreed: planOf(record.body) !== null,
      kept: keptIn(record.body),
      comments: record.comments,
      dependsOn: all
        .filter((one) => record.waitsFor.includes(one.number))
        .map(related),
      neededBy: all.filter((one) => one.waitsFor.includes(number)).map(related),
    };
  }

  move(number: number, stage: Stage): void {
    this.edit(number, (card) => ({ ...card, stage }));
  }

  // Right after another card in the board's order, or on top (null).
  place(number: number, after: number | null): void {
    const moved = this.find(number);
    if (after !== null) this.find(after);
    placeRecord(this.store(), moved, after);
  }

  comment(number: number, text: string): void {
    this.edit(number, (card) => ({
      ...card,
      comments: [...card.comments, said(text)],
    }));
  }

  // The last comment `replaces` says yes to is rewritten; none: added.
  keepComment(
    number: number,
    text: string,
    replaces: (body: string) => boolean,
  ): void {
    this.edit(number, (card) => {
      const at = card.comments.findLastIndex((one) => replaces(one.body));
      const old = card.comments[at];
      const comments = old
        ? card.comments.with(at, { ...old, body: text })
        : [...card.comments, said(text)];
      return { ...card, comments };
    });
  }

  create(
    title: string,
    body: string,
    stage: Stage = "backlog",
    made: (issue: { number: number; url: string }) => void = () => {},
  ): Card {
    const store = this.store();
    const number = Number(store.nextId("cards"));
    const record = store.put("cards", {
      id: String(number),
      number,
      title,
      body,
      stage,
      labels: [],
      closed: false,
      onBoard: true,
      waitsFor: [],
      comments: [],
      at: new Date().toISOString(),
    });
    made({ number, url: cardUrl(number) });
    return this.cardOf(record);
  }

  // An issue made earlier is a card on this board already.
  bring(number: number): { url: string } {
    this.find(number);
    return { url: cardUrl(number) };
  }

  writePlan(number: number, plan: string): void {
    this.edit(number, (card) => ({ ...card, body: withPlan(card.body, plan) }));
  }

  rewrite(number: number, title: string, body: string): void {
    this.edit(number, (card) => ({ ...card, title, body }));
  }

  keepWork(
    number: number,
    kept: Parameters<typeof withKept>[1],
    held: string | null,
  ): void {
    const wanted = held === null ? null : stageLabel(held);
    this.edit(number, (card) => ({
      ...card,
      body: withKept(card.body, kept),
      labels: [
        ...card.labels.filter((label) => !label.startsWith(stageLabel(""))),
        ...(wanted ? [wanted] : []),
      ],
    }));
  }

  setType(number: number, type: CardType | null): void {
    const types = new Set(CARD_TYPES.map(typeLabel));
    this.edit(number, (card) => ({
      ...card,
      labels: [
        ...card.labels.filter((label) => !types.has(label)),
        ...(type ? [typeLabel(type)] : []),
      ],
    }));
  }

  addLabels(number: number, labels: string[]): void {
    this.edit(number, (card) => ({
      ...card,
      labels: [...new Set([...card.labels, ...labels])],
    }));
  }

  removeLabels(number: number, labels: string[]): void {
    this.edit(number, (card) => ({
      ...card,
      labels: card.labels.filter((label) => !labels.includes(label)),
    }));
  }

  markStuck(number: number, stuck: boolean): void {
    this.edit(number, (card) => ({
      ...card,
      labels: [
        ...card.labels.filter((label) => label !== STUCK_LABEL),
        ...(stuck ? [STUCK_LABEL] : []),
      ],
    }));
  }

  dependOn(number: number, on: number): void {
    if (number === on) throw new Refused("A card can't depend on itself.");
    this.find(on);
    this.edit(number, (card) => ({
      ...card,
      waitsFor: card.waitsFor.includes(on)
        ? card.waitsFor
        : [...card.waitsFor, on],
    }));
  }

  replace(number: number, by: number): void {
    if (number === by) throw new Refused("A card can't replace itself.");
    this.find(by);
    this.comment(number, `Replaced by #${String(by)}, which does this now.`);
    this.comment(by, `Replaces #${String(number)}.`);
    this.edit(number, (card) => ({ ...card, closed: true }));
  }

  remove(number: number): void {
    if (this.find(number).stage === "doing")
      throw new Refused(
        `The builder is on #${String(number)}: stop it before deleting the card.`,
      );
    this.edit(number, (card) => ({ ...card, closed: true, onBoard: false }));
  }

  // The card is done: its work was merged (nothing when it is not on the
  // board any more).
  close(number: number): void {
    const card = this.store().get("cards", String(number));
    if (card?.onBoard)
      this.store().put("cards", { ...card, stage: "done", closed: true });
  }

  reopen(number: number): void {
    const card = this.store().get("cards", String(number));
    if (card?.onBoard)
      this.store().put("cards", { ...card, stage: "backlog", closed: false });
  }

  find(number: number): LocalCard {
    const found = this.store().get("cards", String(number));
    if (!found?.onBoard)
      throw new Refused(`There is no card #${String(number)} on the board.`);
    return found;
  }

  edit(number: number, change: (card: LocalCard) => LocalCard): void {
    this.store().put("cards", change(this.find(number)));
  }

  private records(): LocalCard[] {
    return inBoardOrder(this.store());
  }

  private cardOf(record: LocalCard): Card {
    const open = this.records().filter((one) => !one.closed);
    return {
      number: record.number,
      title: record.title,
      stage: record.stage,
      column: STAGE_COLUMNS[record.stage].title,
      url: cardUrl(record.number),
      labels: record.labels,
      closed: record.closed,
      waitsFor: record.waitsFor.filter((one) =>
        open.some((card) => card.number === one),
      ),
    };
  }
}

// Something said, signed by the person on this computer (what the builder
// says carries its own mark in the text: builder/protocol.ts).
export function said(text: string) {
  return { author: whoIsHere(), body: text, at: new Date().toISOString() };
}

function whoIsHere(): string {
  try {
    return userInfo().username;
  } catch {
    return "you";
  }
}
