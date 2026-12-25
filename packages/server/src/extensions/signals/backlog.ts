// The board's Backlog in Signals: each open issue there (or in no column)
// is a signal from the source `backlog`, once, so Sieve sorts it with the
// others; a card the builder got stuck on is not (it stays in Stuck on the
// Factory page), nor an issue an exploration is linked to already. Kept in
// step with the board as the builder last read it (the `work` plug): an
// issue that leaves the Backlog another way (moved to a column, closed)
// takes its signal with it. Only what is true is written: a board that
// could not be read, or does not list an issue now, changes nothing.

import {
  alreadyFor,
  type KobbleSignal,
  type KobbleStore,
} from "@software-factory/core";

import type { CardView } from "../../api.ts";
import type { Card, Cards } from "../../cards/cards.ts";
import type { IdeasPlug } from "../../plugs/ideas.ts";
import type { WorkPlug } from "../../plugs/work.ts";
import { takeOver } from "./others.ts";
import { TICKET_MARK } from "./ticket-text.ts";

// How many new issues are read at once (one read of the issue's text each);
// the rest come with the next run.
const AT_ONCE = 15;
// The longest text of an issue kept with the signal.
const MOST_TEXT = 2000;
const EVERY = 60 * 1000;

export const sourceIdOf = (number: number): string => `#${String(number)}`;

// What an issue says: its title, then its text without the hidden marks
// the factory writes into it, cut when long.
export function issueWords(title: string, body: string): string {
  const plain = body.replaceAll(/<!--[\s\S]*?-->/g, "").trim();
  const text =
    plain.length > MOST_TEXT
      ? `${plain.slice(0, MOST_TEXT).trimEnd()}…`
      : plain;
  return text ? `${title}\n\n${text}` : title;
}

// The version a retrospective's issue says it was seen on (public-text.ts);
// null: the text does not say.
export function versionIn(body: string): string | null {
  return (
    /on Kobble (\d+\.\d+\.\d+)\. Found by a retrospective\./.exec(body)?.[1] ??
    null
  );
}

// A bug stays a bug; a feature or improvement is a request; the rest is an
// idea.
function typeOf(card: CardView): KobbleSignal["type"] {
  if (card.type === "bug") return "bug";
  return card.type ? "request" : "idea";
}

function listed(card: CardView): Card {
  return {
    number: card.number,
    title: card.title,
    stage: card.stage,
    column: card.column,
    url: card.url,
    labels: card.labels ?? [],
    closed: card.closed,
    waitsFor: [],
  };
}

type Options = {
  store: () => KobbleStore | null;
  work: () => WorkPlug | null;
  ideas: () => IdeasPlug | null;
  cards: () => Cards;
  // Something about the signals changed.
  changed: () => void;
  now?: () => Date;
};

type Left = { id: string; status: "dismissed" | "fixed"; to: string | null };

// The signals whose issue is no longer a Backlog idea, and what became of
// each: closed there (dismissed), or work now (fixed, in `#N`). One the
// board does not list is left as it is.
export function leaving(
  signals: KobbleSignal[],
  cards: CardView[],
  ideas: Set<number>,
): Left[] {
  return signals.flatMap((signal): Left[] => {
    const number = signal.issue?.number;
    if (signal.source !== "backlog" || signal.status !== "new" || !number)
      return [];
    if (ideas.has(number)) return [];
    const card = cards.find((one) => one.number === number);
    if (!card) return [];
    return card.closed
      ? [{ id: signal.id, status: "dismissed", to: null }]
      : [{ id: signal.id, status: "fixed", to: sourceIdOf(number) }];
  });
}

export class BacklogSync {
  private running: Promise<void> | null = null;
  private timer: NodeJS.Timeout | null = null;
  private readonly options: Options;
  // Issues found to be Sieve's own tickets: not read again.
  private readonly tickets = new Set<number>();

  constructor(options: Options) {
    this.options = options;
  }

  // A run now, then one a minute while the server runs; the timer never
  // keeps the server up on its own.
  start(): void {
    this.close();
    void this.run();
    this.timer = setInterval(() => {
      void this.run();
    }, EVERY);
    this.timer.unref();
  }

  close(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  // One run at a time; asked during one, it is that one.
  run(): Promise<void> {
    this.running ??= this.once()
      .catch(() => {
        // The board or the records could not be read: nothing changes.
      })
      .finally(() => {
        this.running = null;
      });
    return this.running;
  }

  private async once(): Promise<void> {
    const store = this.options.store();
    const work = this.options.work();
    const view = work?.view();
    if (!store || !work || !view || view.problem) return;
    const ideas = work.ideas();
    let changed = await this.leave(store, view.cards, ideas);
    if (await this.arrive(store, view.cards, ideas)) changed = true;
    if (changed) this.options.changed();
  }

  private async leave(
    store: KobbleStore,
    cards: CardView[],
    ideas: { number: number }[],
  ): Promise<boolean> {
    const gone = leaving(
      store.all("signals"),
      cards,
      new Set(ideas.map((one) => one.number)),
    );
    let changed = false;
    for (const one of gone) {
      if (one.status === "dismissed" && !(await this.closedNow(store, one.id)))
        continue;
      const signal = store.get("signals", one.id);
      if (signal?.status !== "new") continue;
      store.put("signals", { ...signal, status: one.status, to: one.to });
      changed = true;
    }
    return changed;
  }

  // The board's reading can be a minute old, and an issue put back since is
  // open again: the card itself says whether it is closed. One that cannot
  // be asked now waits for the next run.
  private async closedNow(store: KobbleStore, id: string): Promise<boolean> {
    const number = store.get("signals", id)?.issue?.number;
    if (!number) return false;
    try {
      const detail = await this.options.cards().show(number);
      return detail.closed;
    } catch {
      return false;
    }
  }

  // The issues that are not signals yet, as signals (at most AT_ONCE).
  private async arrive(
    store: KobbleStore,
    cards: CardView[],
    ideas: { number: number }[],
  ): Promise<boolean> {
    const known = new Set(store.all("signals").map((one) => one.sourceId));
    const taken = new Set(
      (this.options.ideas()?.all() ?? []).flatMap((one) => [
        one.issue,
        one.work,
        ...(one.partCards ?? []),
      ]),
    );
    // Sieve's own tickets are not signals: those of the things on the page
    // and, by their mark, any other.
    for (const { ticket } of store.sorting().groups)
      if (ticket?.number && !ticket.borrowed) this.tickets.add(ticket.number);
    const wanted = ideas
      .filter(
        (one) =>
          !known.has(sourceIdOf(one.number)) &&
          !taken.has(one.number) &&
          !this.tickets.has(one.number),
      )
      .sort((a, b) => a.number - b.number)
      .slice(0, AT_ONCE);
    for (const idea of wanted) {
      const card = cards.find((one) => one.number === idea.number);
      if (card) await this.take(store, card);
    }
    return wanted.length > 0;
  }

  // The issue's title and text, from the board (its title alone when the
  // text cannot be read now).
  private async take(store: KobbleStore, card: CardView): Promise<void> {
    let body = "";
    let at = (this.options.now ?? (() => new Date()))().toISOString();
    try {
      const detail = await this.options.cards().show(card.number, listed(card));
      body = detail.body;
      if (detail.changedAt && !Number.isNaN(Date.parse(detail.changedAt)))
        at = new Date(detail.changedAt).toISOString();
    } catch {
      // The title says what it is about.
    }
    if (body.includes(TICKET_MARK)) {
      this.tickets.add(card.number);
      await takeOver(store, this.options.cards(), {
        number: card.number,
        title: card.title,
        url: card.url,
        body,
        labels: card.labels ?? [],
        bug: card.type === "bug",
      });
      return;
    }
    const text = issueWords(card.title, body);
    const signals = store.all("signals");
    const own = sourceIdOf(card.number);
    const version = versionIn(body);
    store.put("signals", {
      id: store.nextId("signals"),
      type: typeOf(card),
      source: "backlog",
      sourceId: own,
      customer: null,
      persona: null,
      at,
      text,
      ...(version ? { version } : {}),
      status: "new",
      to: null,
      // Never its own card: a fix that is this very issue now is not "work
      // that exists already" for it.
      already: alreadyFor(
        text,
        this.options.ideas()?.all() ?? [],
        signals.filter((one) => one.to !== own),
      ),
      issue: { number: card.number, title: card.title, url: card.url },
    });
  }
}
