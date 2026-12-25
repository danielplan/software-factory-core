// Sieve's things as tickets on the team's board (the `tasks` slot, never a
// host of its own): each is an open issue in the Backlog, written once when
// it is new and once when Sieve's words for it change. A ticket a person
// changed there is theirs: it is never written over. One moved on or closed
// there is taken as their decision. What could not be written waits here and
// is sent later, never twice. Somebody else's issue that stands alone is the
// ticket as it is, and is only given its group.

import type { KobbleSignal, KobbleStore } from "@software-factory/core";

import type { CardView } from "../../api.ts";
import type { Cards } from "../../cards/cards.ts";
import { closeTicket, issuesOf } from "./issue-acts.ts";
import type { SortGroup } from "./sorter-helpers.ts";
import {
  groupLabel,
  isGroupLabel,
  ticketOf,
  type Written,
} from "./ticket-text.ts";

export type Ticket = NonNullable<SortGroup["ticket"]>;

// A thing waiting to be written to the board.
export const WAITING: Ticket = {
  number: null,
  url: null,
  borrowed: false,
  wrote: null,
  theirs: false,
};

const EVERY = 60 * 1000;

type Options = {
  store: () => KobbleStore | null;
  // Refused while no board is connected.
  cards: () => Cards;
  // The board's cards as the builder last read them.
  board: () => CardView[];
  // The things a person is handing off or dismissing now: left alone.
  busy: () => ReadonlySet<string>;
  // A person decided on the board: the thing leaves the page.
  decided: (id: string, did: "card" | "dismissed", number: number) => void;
  changed: () => void;
};

// Two texts alike, whatever the board did to their line ends.
const same = (one: string, other: string): boolean =>
  one.replaceAll("\r\n", "\n").trim() === other.replaceAll("\r\n", "\n").trim();

// Whether the issue is not as Sieve left it.
function changedSince(
  now: { title: string; body: string; labels: string[] },
  wrote: Written,
): boolean {
  return (
    !same(now.title, wrote.title) ||
    !same(now.body, wrote.body) ||
    now.labels.find(isGroupLabel) !== (wrote.group ?? undefined)
  );
}

// What a card's place says was decided about it, if anything.
function movedOn(card: {
  stage?: string | null;
  closed?: boolean;
}): "card" | "dismissed" | null {
  if (["todo", "doing", "done"].includes(card.stage ?? "")) return "card";
  return card.closed ? "dismissed" : null;
}

export class Tickets {
  private running: Promise<void> = Promise.resolve();
  private timer: NodeJS.Timeout | null = null;
  private readonly options: Options;

  constructor(options: Options) {
    this.options = options;
  }

  start(): void {
    this.close();
    this.timer = setInterval(() => {
      void this.sync();
    }, EVERY);
    this.timer.unref();
  }

  close(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  // Brings the board in line with the things. One run after the other, so
  // nothing is made twice.
  sync(): Promise<void> {
    this.running = this.running.then(() => this.once());
    return this.running;
  }

  // Done with what is being written now.
  idle(): Promise<void> {
    return this.running;
  }

  private groups(): SortGroup[] {
    return this.options.store()?.sorting().groups ?? [];
  }

  // Tickets joined into another: closed, once that one has its issue.
  private async closeJoined(): Promise<void> {
    const store = this.options.store();
    for (const { number, into } of store?.sorting().closing ?? []) {
      const to = this.groups().find((one) => one.id === into)?.ticket?.number;
      if (!to) continue;
      try {
        await closeTicket(
          this.options.cards(),
          number,
          `Moved into #${String(to)}`,
        );
      } catch {
        continue;
      }
      const sorting = store?.sorting();
      if (sorting)
        store?.saveSorting({
          ...sorting,
          closing: sorting.closing?.filter((one) => one.number !== number),
        });
    }
  }

  private async once(): Promise<void> {
    let changed = false;
    for (const { id } of this.groups()) {
      // Read again each time: it may have changed while the one before was
      // written.
      const group = this.groups().find((one) => one.id === id);
      if (!group?.ticket || this.options.busy().has(id)) continue;
      try {
        if (await this.one(group, group.ticket)) changed = true;
      } catch {
        // No board, or it did not answer: it waits and is sent later.
      }
    }
    await this.closeJoined();
    if (changed) this.options.changed();
  }

  private async one(group: SortGroup, ticket: Ticket): Promise<boolean> {
    if (await this.takenUp(group, ticket)) return true;
    if (ticket.theirs) return false;
    const signals = this.signalsOf(group);
    const [issue] = issuesOf(signals);
    if (signals.length === 1 && issue && (ticket.borrowed || !ticket.number))
      return await this.borrow(group, ticket, issue.issue);
    const want = ticketOf(group, signals);
    if (!want) return false;
    // More belongs to somebody's issue now: a ticket of Sieve's own.
    const own = ticket.borrowed ? WAITING : ticket;
    if (own.number === null) return await this.make(group, want);
    return await this.rewrite(group, own, own.number, want);
  }

  private signalsOf(group: SortGroup): KobbleSignal[] {
    const store = this.options.store();
    return group.signals.flatMap((id) => store?.get("signals", id) ?? []);
  }

  // Whether a person closed the issue or moved it on, on the board. The
  // builder's last reading may be older than what happened since (a Take
  // back), so the card itself is asked before anything is decided.
  private async takenUp(group: SortGroup, ticket: Ticket): Promise<boolean> {
    const read = this.options
      .board()
      .find((one) => one.number === ticket.number);
    if (!read || !movedOn(read)) return false;
    const now = await this.options.cards().show(read.number);
    const did = movedOn(now);
    if (!did) return false;
    this.options.decided(group.id, did, read.number);
    return true;
  }

  private async borrow(
    group: SortGroup,
    ticket: Ticket,
    issue: NonNullable<KobbleSignal["issue"]>,
  ): Promise<boolean> {
    const want = ticketOf(group, [])?.group ?? null;
    const had = ticket.wrote?.group ?? null;
    if (ticket.number === issue.number && had === want) return false;
    await this.label(issue.number, had, want);
    this.keep(group.id, {
      number: issue.number,
      url: issue.url,
      borrowed: true,
      wrote: { title: issue.title, body: issue.title, group: want },
      theirs: false,
    });
    return true;
  }

  private async make(group: SortGroup, want: Written): Promise<boolean> {
    const cards = this.options.cards();
    // Kept as soon as the issue exists, so it is never made twice.
    const made = ({ number, url }: { number: number; url: string }) => {
      this.keep(group.id, { ...WAITING, number, url });
    };
    const card = await cards.create(want.title, want.body, "backlog", made);
    made(card);
    await this.label(card.number, null, want.group);
    this.keep(group.id, {
      ...WAITING,
      number: card.number,
      url: card.url,
      wrote: want,
    });
    return true;
  }

  private async rewrite(
    group: SortGroup,
    ticket: Ticket,
    number: number,
    want: Written,
  ): Promise<boolean> {
    const { wrote } = ticket;
    if (
      wrote?.title === want.title &&
      wrote.body === want.body &&
      wrote.group === want.group
    )
      return false;
    const cards = this.options.cards();
    if (!cards.rewrite) return false;
    // Made, but not finished: put on the board first.
    if (!wrote) await cards.bring(number);
    else {
      // Read before writing: what a person wrote is never written over.
      const now = await cards.show(number);
      if (changedSince(now, wrote)) return this.leave(group.id, ticket, now);
    }
    await cards.rewrite(number, want.title, want.body);
    await this.label(number, wrote?.group ?? null, want.group);
    this.keep(group.id, { ...ticket, wrote: want });
    return true;
  }

  // The person's ticket from now on: the page shows their words.
  private leave(
    id: string,
    ticket: Ticket,
    now: { title: string; body: string },
  ): boolean {
    const detail = now.body.split("\n---")[0]?.trim() ?? "";
    this.change(id, (one) => ({
      ...one,
      title: now.title,
      detail,
      ticket: { ...ticket, theirs: true },
    }));
    return true;
  }

  private async label(
    number: number,
    had: string | null,
    want: string | null,
  ): Promise<void> {
    if (had === want) return;
    const cards = this.options.cards();
    if (had) await cards.removeLabels?.(number, [had]);
    if (!want) return;
    await cards.addLabels?.(number, [want]);
    // The group's icon rides on its label, for the other computers.
    const icons = this.options.store()?.sorting().icons ?? {};
    const icon = Object.entries(icons).find(
      ([topic]) => groupLabel(topic) === want,
    )?.[1];
    if (icon) await cards.describeLabel?.(want, icon);
  }

  private keep(id: string, ticket: Ticket): void {
    this.change(id, (one) => ({ ...one, ticket }));
  }

  private change(id: string, next: (group: SortGroup) => SortGroup): void {
    const store = this.options.store();
    if (!store) return;
    const sorting = store.sorting();
    store.saveSorting({
      ...sorting,
      groups: sorting.groups.map((one) => (one.id === id ? next(one) : one)),
    });
  }
}
