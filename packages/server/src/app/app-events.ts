// What another program hears on the app API's stream (app-api.ts): what
// happened to the board's cards and which signals came in, between two
// looks at the factory's state.

import type { ServerResponse } from "node:http";

import type { KobbleSignal } from "@software-factory/core";

import type { WorkView } from "../api.ts";

// The cards the builder is at work on now.
export function workingNumbers(view: WorkView): Set<number> {
  const { builder } = view;
  return new Set(
    [builder.working, ...builder.also].flatMap((one) =>
      one ? [one.number] : [],
    ),
  );
}

// What happened to a card, as the stream says it.
export type CardEvent = {
  number: number;
  title: string;
  what: "started" | "review-ready" | "merged" | "reverted" | "stuck" | "done";
};

// Where each card stood at one look at the board.
type Seen = Map<number, Place>;

function seenOf(view: WorkView | null): Seen {
  const working = view ? workingNumbers(view) : new Set<number>();
  return new Map(
    (view?.cards ?? []).map((card) => [
      card.number,
      {
        working: working.has(card.number),
        stage: card.stage,
        merged: card.pullRequestState === "merged",
        stuck: card.stuck === true,
        reverted: card.reverted === true,
      },
    ]),
  );
}

// What happened to the cards between two looks at the board: each card
// the builder started, that reached Review or Done, whose pull request was
// merged ("reverted" is deprecated and never happens now), or that the builder got
// stuck on.
export function cardEvents(
  before: WorkView | null,
  after: WorkView | null,
): CardEvent[] {
  const was = seenOf(before);
  const now = seenOf(after);
  return (after?.cards ?? []).flatMap((card) => {
    const is = now.get(card.number);
    if (!is) return [];
    const then = was.get(card.number) ?? NOWHERE;
    return STEPS.filter(([, reached]) => reached(is) && !reached(then)).map(
      ([what]) => ({ number: card.number, title: card.title, what }),
    );
  });
}

type Place = {
  working: boolean;
  stage: string | null;
  merged: boolean;
  reverted: boolean;
  stuck: boolean;
};

// A card not seen before.
const NOWHERE: Place = {
  working: false,
  stage: null,
  merged: false,
  reverted: false,
  stuck: false,
};

// Each step a card can reach, told when it reaches it.
const STEPS: [CardEvent["what"], (place: Place) => boolean][] = [
  ["started", (place) => place.working],
  ["review-ready", (place) => place.stage === "review"],
  ["merged", (place) => place.merged],
  ["reverted", (place) => place.reverted],
  ["stuck", (place) => place.stuck],
  ["done", (place) => place.stage === "done"],
];

// The stream of what happens to cards and signals, for the programs that
// listen. It looks whenever the factory's state changes, and only while
// someone listens: the first look is where it starts from, so a program
// hears only what happens after it began listening.
export class AppEvents {
  private readonly watchers = new Set<ServerResponse>();
  private last: { work: WorkView | null; signals: Set<string> } | null = null;
  private readonly read: () => {
    work: WorkView | null;
    signals: KobbleSignal[];
  };

  constructor(read: () => { work: WorkView | null; signals: KobbleSignal[] }) {
    this.read = read;
  }

  watch(response: ServerResponse): void {
    response.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-store",
      connection: "keep-alive",
    });
    if (this.watchers.size === 0) this.last = null;
    this.watchers.add(response);
    response.on("close", () => this.watchers.delete(response));
    response.write(": connected\n\n");
    this.look();
  }

  // The factory's state changed: what happened since the last look goes out.
  look(): void {
    if (this.watchers.size === 0) return;
    const { work, signals } = this.read();
    const before = this.last;
    this.last = { work, signals: new Set(signals.map((one) => one.id)) };
    if (!before) return;
    for (const one of cardEvents(before.work, work)) this.tell("card", one);
    for (const signal of signals)
      if (!before.signals.has(signal.id))
        this.tell("signal", {
          id: signal.id,
          type: signal.type,
          source: signal.source,
          text: signal.text,
        });
  }

  private tell(event: string, data: unknown): void {
    const text = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const response of this.watchers) response.write(text);
  }
}
