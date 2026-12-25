// Sieve on the Signals page: goes through what waits only when the team
// presses Go through them, one round at a time (sieve-round.ts): an agent
// with its own files and tools, which files the signals onto tickets
// (sieve-write.ts). Then what the team does with each ticket: hand it off (a
// card in To do, or the quotes added to the open card it is the same as),
// explore it or dismiss it. What was done is listed under Done.

import type {
  Claude,
  Exploration,
  KobbleStore,
  PersonaTest,
} from "@software-factory/core";

import type { Cards } from "../../cards/cards.ts";
import type { IdeasPlug } from "../../plugs/ideas.ts";
import { Refused } from "../../refused.ts";
import { dismissSignals, exploreSignals } from "./actions.ts";
import { closeTicket } from "./issue-acts.ts";
import { type Tickets, WAITING } from "./tickets.ts";
import { handOffGroups } from "./hand-off.ts";
import { answered } from "./proposals.ts";
import type { SignalsPlug } from "../../plugs/signals.ts";
import type { SieveCard } from "./sieve-deps.ts";
import { historyOf } from "./sieve-history.ts";
import {
  type Progress,
  Round,
  textsWaiting,
  unsortedOf,
} from "./sieve-round.ts";
import {
  freshOf,
  type SortGroup,
  type Sorting,
  stillOpen,
} from "./sorter-helpers.ts";
import { arranged, doneView } from "./sorting-view.ts";
import { type Waits, withWaits } from "./by-itself.ts";
import { type Doing, heldSignals, WorkingThings } from "./working.ts";

// How many done things Done keeps, the last ones.
const DONE_KEPT = 30;

type Done = Sorting["done"][number];

export type SortingView = {
  // Sieve is going through them now.
  sorting: boolean;
  // When it last went through them; none before the first time.
  at: string | null;
  // Each with what a clear one waits for before it goes by itself.
  groups: (SortGroup & { waits?: Waits })[];
  // The things being handed off or dismissed now (working.ts).
  working: { id: string; did: Doing }[];
  // What became of each; a card's column on the board now, when known.
  done: (Omit<Done, "group"> & { column: string | null; back: boolean })[];
  // The new signals Sieve has not gone through yet.
  unsorted: string[];
  problem: string | null;
  // While it goes through them: what it does now, and how far it is.
  doing: string | null;
  progress: Progress | null;
  // The texts it still has to take signals out of.
  texts: number;
  // Where each signal of the last round went.
  last: NonNullable<Sorting["last"]>;
  // The tickets planned next, and each group's icon.
  next: string[];
  icons: Record<string, string>;
  // The signals put away, with why.
  putAway: { id: string; text: string; why: string }[];
};

type SorterOptions = {
  claude: Claude;
  project: string;
  // The project's factory/ folder, for its own Sieve files.
  factory: string;
  // Signals' plug: what is taken out of a text is kept there.
  report: SignalsPlug["report"];
  // The records, or null before the factory is made.
  store: () => KobbleStore | null;
  // What Sieve may look at beside the signals (other extensions' plugs).
  explorations: () => Exploration[];
  cards: () => SieveCard[];
  test: (id: string) => PersonaTest | null;
  // New things that came out of a run as bugs: Sieve tries them out.
  tryOut?: (ids: string[]) => void;
  // Writes the things to the board (tickets.ts); without it they stay here.
  tickets?: Pick<Tickets, "sync">;
  // Something changed for the page.
  changed: () => void;
  // Done before Sieve reads the signals (the board's Backlog read in).
  prepare?: () => Promise<void>;
};

export class Sorter {
  private running: Promise<void> | null = null;
  private round: Round | null = null;
  private problem: string | null = null;
  // Stop was pressed during the last round: nothing starts another by itself.
  private halted = false;
  private readonly options: SorterOptions;
  private readonly working: WorkingThings;

  constructor(options: SorterOptions) {
    this.options = options;
    this.working = new WorkingThings(options.changed);
  }

  private records(): KobbleStore {
    const store = this.options.store();
    if (!store) throw new Refused("There is no factory yet.");
    return store;
  }

  view(): SortingView {
    const store = this.options.store();
    const sorting = store?.sorting() ?? null;
    const working = this.working.list();
    const held = heldSignals(sorting?.groups ?? [], working);
    return {
      sorting: this.running !== null,
      at: sorting?.at ?? null,
      groups: sorting
        ? withWaits(
            stillOpen(sorting, new Set([...freshOf(store), ...held])),
            sorting.next,
          )
        : [],
      working,
      done: doneView(sorting),
      unsorted: unsortedOf(store),
      problem: this.problem,
      ...this.roundView(store),
      ...arranged(store, sorting),
      last: sorting?.last ?? [],
    };
  }

  // The round that is going, if one is.
  private roundView(store: KobbleStore | null) {
    return {
      doing: this.round?.doing ?? null,
      progress: this.round?.progress() ?? null,
      texts: textsWaiting(store).length,
    };
  }

  // Go through them: all that waits, once; pressed again during a round,
  // the same round.
  sort(): Promise<void> {
    this.running ??= this.once().finally(() => {
      this.running = null;
      this.round = null;
      this.options.changed();
    });
    this.options.changed();
    return this.running;
  }

  // Stop: what is placed stays, the rest still waits.
  stop(): void {
    this.halted = this.round !== null;
    this.round?.halt(this.options.claude);
    this.options.changed();
  }

  get stopped(): boolean {
    return this.halted;
  }

  // A thing, as it stands now; refused when it is gone.
  thing(id: string): SortGroup {
    const group = this.view().groups.find((one) => one.id === id);
    if (!group) throw new Refused(`There is no thing “${id}”.`);
    return group;
  }

  // The things being handed off or dismissed now.
  busy(): Set<string> {
    return new Set(this.working.list().map((one) => one.id));
  }

  // Brings the board in line after a person changed the tickets.
  writeBoard(): Promise<void> {
    return this.options.tickets?.sync() ?? Promise.resolve();
  }

  // Puts the things that stayed on this computer on the board too.
  async putOnBoard(): Promise<void> {
    this.change((groups) =>
      groups.map((one) => (one.ticket ? one : { ...one, ticket: WAITING })),
    );
    await this.options.tickets?.sync();
  }

  // A person closed a thing's ticket, or moved it on, on the board.
  decided(id: string, did: "card" | "dismissed", number: number): void {
    const group = this.view().groups.find((one) => one.id === id);
    if (!group) return;
    const to = did === "card" ? `#${String(number)}` : null;
    const store = this.records();
    for (const one of group.signals) {
      const signal = store.get("signals", one);
      if (signal)
        store.put("signals", {
          ...signal,
          status: did === "card" ? "fixed" : "dismissed",
          to,
        });
    }
    this.finish(group, did, to);
  }

  // Yes or No to one of Sieve's proposals for a thing (proposals.ts): Yes
  // changes the things, No only takes the proposal away.
  answer(id: string, proposal: string, yes: boolean): void {
    const { proposals } = this.thing(id);
    this.working.free(id);
    const other = proposals.find((one) => one.id === proposal)?.with;
    if (other) this.working.free(other);
    const before = this.records().sorting().groups;
    this.change((groups) => answered(groups, id, proposal, yes));
    this.closeJoined(before, id);
    void this.options.tickets?.sync();
  }

  // Hand off (hand-off.ts).
  async handOff(id: string, cards: () => Cards): Promise<Done> {
    const [done] = await this.handOffAll([id], cards);
    if (!done) throw new Refused(`There is no thing “${id}”.`);
    return done;
  }

  // Hand off N bugs.
  async handOffAll(
    ids: readonly string[],
    cards: () => Cards,
  ): Promise<Done[]> {
    // A thing still waiting for its issue is written first.
    if (ids.some((id) => this.thing(id).ticket?.number === null))
      await this.options.tickets?.sync();
    const groups = ids.map((id) => this.thing(id));
    if (groups.some((one) => one.ticket?.number === null && one.card === null))
      throw new Refused(
        "It is not on the board yet. Try again once the board answers.",
      );
    return this.working.during(ids, "handoff", () =>
      handOffGroups(
        groups,
        { store: this.records(), project: this.options.project, cards },
        (group, { did, to }) => this.finish(group, did, to),
      ),
    );
  }

  explore(id: string, ideas: IdeasPlug | null): Done {
    this.working.free(id);
    const group = this.thing(id);
    const { exploration } = exploreSignals(
      this.records(),
      group.signals,
      ideas,
      { ...group, ticket: group.ticket?.number ?? null },
    );
    return this.finish(group, "exploration", exploration.id);
  }

  // Dismiss: the issues in it are closed on the board with "Dismissed by
  // Sieve: <why>" (the thing's line).
  async dismiss(id: string, cards?: () => Cards): Promise<Done> {
    const group = this.thing(id);
    return this.working.during([id], "dismiss", async () => {
      // Its own ticket is closed too; the issues are closed below.
      const { number, borrowed } = group.ticket ?? {};
      if (cards && number && !borrowed)
        await closeTicket(cards(), number, `Dismissed by Sieve: ${group.why}`);
      await dismissSignals(
        this.records(),
        group.signals,
        cards ? { cards, why: group.why } : undefined,
      );
      return this.finish(group, "dismissed", null);
    });
  }

  // The thing leaves, and the Done line says what became of it.
  private finish(group: SortGroup, did: Done["did"], to: string | null): Done {
    // A thing dismissed keeps when, to know it when it is heard again.
    const done: Done = {
      did,
      id: to,
      title: group.title,
      ...(did === "dismissed" ? { at: new Date().toISOString(), group } : {}),
    };
    const store = this.records();
    const sorting = store.sorting();
    store.saveSorting({
      ...sorting,
      groups: sorting.groups.filter((one) => one.id !== group.id),
      next: sorting.next?.filter((one) => one !== group.id),
      done: [...sorting.done, done].slice(-DONE_KEPT),
    });
    // The ticket as it was is only kept, not told.
    const told = { ...done };
    delete told.group;
    return told;
  }

  // The tickets a merge took away: their issues are closed as moved into
  // the one that stayed.
  private closeJoined(before: SortGroup[], into: string): void {
    const store = this.records();
    const sorting = store.sorting();
    const there = new Set(sorting.groups.map((one) => one.id));
    const closing = before.flatMap(({ id, ticket }) =>
      !there.has(id) && ticket?.number && !ticket.borrowed
        ? [{ number: ticket.number, into }]
        : [],
    );
    if (closing.length)
      store.saveSorting({
        ...sorting,
        closing: [...(sorting.closing ?? []), ...closing],
      });
  }

  private change(next: (groups: SortGroup[]) => SortGroup[]): void {
    const store = this.records();
    const sorting = store.sorting();
    store.saveSorting({ ...sorting, groups: next(sorting.groups) });
    this.options.changed();
  }

  private async once(): Promise<void> {
    await this.options.prepare?.();
    const store = this.options.store();
    if (!store) return;
    const round = new Round(store);
    this.problem = null;
    this.halted = false;
    if (round.empty) return;
    this.round = round;
    this.options.changed();
    const before = new Set(store.sorting().groups.map((one) => one.id));
    try {
      await round.run(this.options.claude, {
        store,
        project: this.options.project,
        factory: this.options.factory,
        cards: this.options.cards,
        explorations: this.options.explorations,
        report: this.options.report,
        test: this.options.test,
        history: (words) => historyOf(this.options.project, words),
        board: this.options.tickets !== undefined,
        saved: this.options.changed,
      });
    } catch (error) {
      this.problem =
        error instanceof Refused
          ? error.message
          : `Sieve stopped: ${String(error)}`;
    }
    // Written once, when the round is over, however it ended.
    await this.options.tickets?.sync();
    this.options.tryOut?.(
      store
        .sorting()
        .groups.map((one) => one.id)
        .filter((id) => !before.has(id)),
    );
  }
}
