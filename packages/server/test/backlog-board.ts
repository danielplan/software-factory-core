// A made-up board for the Backlog's tests: cards as the builder last read
// them, the cards' calls recorded, and the Backlog read into Signals.

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { KobbleStore } from "@software-factory/core";

import type { CardView } from "../src/api.ts";
import type { CardDetail, Cards } from "../src/cards/cards.ts";
import { BacklogSync } from "../src/extensions/signals/backlog.ts";
import type { WorkPlug } from "../src/plugs/work.ts";
import { plugsOf } from "./plugs.ts";

export function card(
  number: number,
  more: Partial<CardView> = {},
): CardView & { stage: CardView["stage"] } {
  return {
    number,
    title: `Issue ${String(number)}`,
    stage: "backlog",
    column: "Backlog",
    url: `https://example.com/issues/${String(number)}`,
    pullRequest: null,
    closed: false,
    asks: false,
    ...more,
  };
}

// A board of these cards, as the builder last read it: the Backlog's ideas
// are the open ones in the Backlog or in no column, not stuck.
export function boardOf(cards: CardView[], problem: string | null = null) {
  const board = { cards, problem };
  const work = {
    view: () => ({ ...board }) as unknown as ReturnType<WorkPlug["view"]>,
    ideas: () =>
      board.cards
        .filter(
          (one) =>
            !one.closed &&
            !one.stuck &&
            !one.unfinished &&
            (one.stage === null || one.stage === "backlog"),
        )
        .map(({ number, title, url }) => ({ number, title, url })),
  } as unknown as WorkPlug;
  return { board, work };
}

export type Calls = {
  shown: number[];
  comments: [number, string][];
  closed: [number, string][];
  moved: [number, string][];
  plans: [number, string][];
};

export function cardsOf(
  bodies: Record<number, string> = {},
  closing = true,
  // The issues that are closed when the card itself is asked.
  closedNow = new Set<number>(),
): { cards: Cards; calls: Calls } {
  const calls: Calls = {
    shown: [],
    comments: [],
    closed: [],
    moved: [],
    plans: [],
  };
  const cards = {
    show: (number: number) => {
      calls.shown.push(number);
      return Promise.resolve({
        body: bodies[number] ?? "",
        closed: closedNow.has(number),
        changedAt: "2026-12-01T10:00:00Z",
      } as unknown as CardDetail);
    },
    comment: (number: number, text: string) => {
      calls.comments.push([number, text]);
      return Promise.resolve();
    },
    move: (number: number, stage: string) => {
      calls.moved.push([number, stage]);
      return Promise.resolve();
    },
    writePlan: (number: number, plan: string) => {
      calls.plans.push([number, plan]);
      return Promise.resolve();
    },
    ...(closing
      ? {
          close: (number: number, why: string) => {
            calls.closed.push([number, why]);
            return Promise.resolve();
          },
        }
      : {}),
  } as unknown as Cards;
  return { cards, calls };
}

export function store() {
  return new KobbleStore(mkdtempSync(join(tmpdir(), "backlog-")));
}

export function syncOf(
  records: KobbleStore,
  work: WorkPlug,
  cards: Cards,
  ideas = plugsOf(records).ideas,
) {
  let changes = 0;
  const sync = new BacklogSync({
    store: () => records,
    work: () => work,
    ideas: () => ideas,
    cards: () => cards,
    changed: () => {
      changes += 1;
    },
    now: () => new Date("2026-12-13T09:00:00Z"),
  });
  return { sync, changes: () => changes };
}
