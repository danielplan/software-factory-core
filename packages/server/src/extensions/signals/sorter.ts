// Sieve on the Signals page: goes through the new signals only when the
// team presses Go through them (sort.ts), one run at a time: it files them
// into signals and topics and writes the words of each signal it touched
// (describe.ts). Then what the team does with each signal: hand it off (a
// bug only: a new card with what is wanted, or the quotes added to the open
// card it is the same as), explore it or dismiss it. What was done is listed
// under Done. New signals after that: Sieve goes through only those when
// asked, adding each quote to a signal already there or making a new one
// among them; what is there and Done stay. A run that fails keeps what there
// was and says why.

import type {
  Claude,
  Exploration,
  KobbleSignal,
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
import { describeTouched } from "./describe.ts";
import { dismissedOf, freshOf, keptOf, stillOpen } from "./sorter-helpers.ts";
import { type Doing, heldSignals, WorkingThings } from "./working.ts";
import {
  askSieve,
  handledOf,
  mergedOf,
  type OpenCard,
  type SortGroup,
  type SortInput,
  type Sorting,
} from "./sort.ts";

// How many done things Done keeps, the last ones.
const DONE_KEPT = 30;

type Done = Sorting["done"][number];

export type SortingView = {
  // Sieve is going through them now.
  sorting: boolean;
  // When it last went through them; none before the first time.
  at: string | null;
  groups: SortGroup[];
  // The things being handed off or dismissed now (working.ts).
  working: { id: string; did: Doing }[];
  // What became of each; a card's column on the board now, when known.
  done: (Done & { column: string | null })[];
  // The new signals Sieve has not gone through yet.
  unsorted: string[];
  problem: string | null;
};

type SorterOptions = {
  claude: Claude;
  project: string;
  // The records, or null before the factory is made.
  store: () => KobbleStore | null;
  // What Sieve is given beside the signals (other extensions' plugs).
  explorations: () => Exploration[];
  cards: () => OpenCard[];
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
  private problem: string | null = null;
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
    const sorting = this.options.store()?.sorting() ?? null;
    const fresh = freshOf(this.options.store());
    const sorted = new Set(sorting?.sorted ?? []);
    const working = this.working.list();
    const held = heldSignals(sorting?.groups ?? [], working);
    return {
      sorting: this.running !== null,
      at: sorting?.at ?? null,
      groups: sorting ? stillOpen(sorting, new Set([...fresh, ...held])) : [],
      working,
      done: (sorting?.done ?? []).map((one) => ({ ...one, column: null })),
      unsorted: [...fresh].filter((id) => !sorted.has(id)),
      problem: this.problem,
    };
  }

  // Go through them: all the new signals, once; pressed again during a
  // run, the same run.
  sort(): Promise<void> {
    this.running ??= this.once().finally(() => {
      this.running = null;
      this.options.changed();
    });
    this.options.changed();
    return this.running;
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
    this.change((groups) => answered(groups, id, proposal, yes));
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
      ...(did === "dismissed" ? { at: new Date().toISOString() } : {}),
    };
    const store = this.records();
    const sorting = store.sorting();
    store.saveSorting({
      ...sorting,
      groups: sorting.groups.filter((one) => one.id !== group.id),
      done: [...sorting.done, done].slice(-DONE_KEPT),
    });
    return done;
  }

  private change(next: (groups: SortGroup[]) => SortGroup[]): void {
    const store = this.records();
    const sorting = store.sorting();
    store.saveSorting({ ...sorting, groups: next(sorting.groups) });
    this.options.changed();
  }

  // What Sieve is given: the signals it has not seen, the open
  // explorations and cards, the signals handled before and the things
  // already on the page.
  private inputOf(
    unseen: KobbleSignal[],
    all: KobbleSignal[],
    things: SortGroup[],
  ): SortInput {
    return {
      signals: unseen.map((signal) => ({
        signal,
        test: signal.step ? this.options.test(signal.step.test) : null,
      })),
      explorations: this.options
        .explorations()
        .filter((one) => one.status === "exploring"),
      cards: this.options.cards(),
      handled: handledOf(all),
      dismissed: dismissedOf(this.records().sorting()),
      things: things.map(({ id, title, type, topic }) => ({
        id,
        title,
        type,
        topic,
      })),
    };
  }

  private async once(): Promise<void> {
    await this.options.prepare?.();
    const store = this.options.store();
    if (!store) return;
    const all = store.all("signals");
    const before = store.sorting();
    const fresh = freshOf(store);
    const seen = new Set(before.sorted);
    const unseen = all.filter((one) => fresh.has(one.id) && !seen.has(one.id));
    const things = stillOpen(before, fresh);
    try {
      const sorted =
        unseen.length === 0
          ? { groups: [], joins: new Map(), before: new Map() }
          : await askSieve(
              { claude: this.options.claude, project: this.options.project },
              this.inputOf(unseen, all, things),
            );
      const planned = mergedOf(things, sorted);
      await describeTouched(
        { claude: this.options.claude, project: this.options.project },
        planned,
        sorted,
        (signal) => ({
          signal,
          test: signal.step ? this.options.test(signal.step.test) : null,
        }),
        all,
      );
      const now = store.sorting();
      const added = new Set(sorted.groups.map((one) => one.id));
      // The new things go to the board.
      const written = this.options.tickets
        ? planned.map((one) =>
            added.has(one.id) ? { ...one, ticket: WAITING } : one,
          )
        : planned;
      store.saveSorting({
        at: new Date().toISOString(),
        sorted: [
          ...new Set([...before.sorted, ...unseen.map((one) => one.id)]),
        ],
        groups: keptOf(written, sorted.groups, now.groups),
        done: now.done,
      });
      this.problem = null;
      await this.options.tickets?.sync();
      // The things this run made, as they came out: the bugs are tried out.
      this.options.tryOut?.(sorted.groups.map((one) => one.id));
    } catch (error) {
      this.problem =
        error instanceof Refused
          ? error.message
          : `Sieve stopped: ${String(error)}`;
    }
  }
}
