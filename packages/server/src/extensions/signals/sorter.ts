// Sieve on the Signals page: goes through the new signals only when the
// team presses Go through them (sort.ts), one run at a time: it files them
// into signals and topics, writes the words of each signal it touched
// (describe.ts), and asks Bolt for a plan for every bug before showing them,
// a few at a time; so Hand off makes the card at once. Then what the team
// does with each signal: hand it off (a bug only: a new card with Bolt's plan,
// or the quotes added to the open card it is the same as), explore it or
// dismiss it. What was done is listed under Done. New signals after that:
// Sieve goes through only those when asked, adding each quote to a signal
// already there or making a new one among them; what is there and Done stay.
// A run that fails keeps what there was and says why.

import type {
  Claude,
  Exploration,
  KobbleSignal,
  KobbleStore,
  PersonaTest,
  TryOut,
} from "@software-factory/core";

import type { Cards } from "../../cards/cards.ts";
import type { IdeasPlug } from "../../plugs/ideas.ts";
import { Refused } from "../../refused.ts";
import { dismissSignals, exploreSignals } from "./actions.ts";
import { handOffGroups } from "./hand-off.ts";
import { answered } from "./proposals.ts";
import { describeTouched } from "./describe.ts";
import {
  dismissedOf,
  freshOf,
  inBatches,
  keptOf,
  stillOpen,
} from "./sorter-helpers.ts";
import { type Doing, heldSignals, WorkingThings } from "./working.ts";
import type { FixPlan, Heard } from "./fix-plan.ts";
import {
  askSieve,
  handledOf,
  mergedOf,
  type OpenCard,
  type SortGroup,
  type SortInput,
  type Sorting,
} from "./sort.ts";

// How many plans Bolt makes at once.
const PLANS_AT_ONCE = 3;
// How many done things Done keeps, the last ones.
const DONE_KEPT = 30;

type Done = Sorting["done"][number];

export type SortingView = {
  // Sieve is going through them now (Bolt's plans included).
  sorting: boolean;
  // When it last went through them; none before the first time.
  at: string | null;
  groups: SortGroup[];
  // The things Bolt is planning now, moved to Hand off.
  planning: string[];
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
  // Bolt's quick, read-only plan for signals (fix-plan.ts), from what Sieve
  // saw when it tried the bug out, when it did.
  plan: (heard: Heard[], tryOut?: TryOut | null) => Promise<FixPlan>;
  // New things that came out of a run as bugs: Sieve tries them out.
  tryOut?: (ids: string[]) => void;
  // Something changed for the page.
  changed: () => void;
  // Done before Sieve reads the signals (the board's Backlog read in).
  prepare?: () => Promise<void>;
};

export class Sorter {
  private running: Promise<void> | null = null;
  private problem: string | null = null;
  private readonly planning = new Set<string>();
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
      planning: [...this.planning],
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

  // Yes or No to one of Sieve's proposals for a thing (proposals.ts): Yes
  // changes the things, No only takes the proposal away. A thing that holds
  // other signals after it has no plan: Bolt plans it again when it goes to
  // Hand off.
  answer(id: string, proposal: string, yes: boolean): void {
    const { proposals } = this.thing(id);
    this.working.free(id);
    const other = proposals.find((one) => one.id === proposal)?.with;
    if (other) this.working.free(other);
    const before = new Set(this.view().groups.map((one) => one.id));
    this.change((groups) => answered(groups, id, proposal, yes));
    if (!yes) return;
    for (const one of this.view().groups)
      if (
        (one.id === id || !before.has(one.id)) &&
        one.kind === "handoff" &&
        one.card === null &&
        one.plan === null
      )
        void this.planOne(one);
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
    const groups = ids.map((id) => this.thing(id));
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
      group,
    );
    return this.finish(group, "exploration", exploration.id);
  }

  // Dismiss: the issues in it are closed on the board with "Dismissed by
  // Sieve: <why>" (the thing's line).
  async dismiss(id: string, cards?: () => Cards): Promise<Done> {
    const group = this.thing(id);
    return this.working.during([id], "dismiss", async () => {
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

  private heard(group: SortGroup): Heard[] {
    const store = this.records();
    return group.signals.flatMap((id) => {
      const signal = store.get("signals", id);
      if (!signal) return [];
      const test = signal.step ? this.options.test(signal.step.test) : null;
      return [{ signal, test }];
    });
  }

  // Bolt's plan for one thing, kept with it; none when Bolt could not make
  // one (Hand off then makes the card without a plan).
  private async planned(group: SortGroup): Promise<SortGroup> {
    try {
      return {
        ...group,
        plan: await this.options.plan(this.heard(group), group.tryOut),
      };
    } catch {
      return group;
    }
  }

  // Bolt's plan again, from what Sieve saw when it tried the bug out.
  replan(id: string): void {
    const group = this.view().groups.find((one) => one.id === id);
    if (group?.kind === "handoff" && group.card === null)
      void this.planOne(group);
  }

  private async planOne(group: SortGroup): Promise<void> {
    this.planning.add(group.id);
    this.options.changed();
    const { plan } = await this.planned(group);
    this.planning.delete(group.id);
    this.change((groups) =>
      groups.map((one) => (one.id === group.id ? { ...one, plan } : one)),
    );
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
      await inBatches(
        planned.filter(
          (one) =>
            one.kind === "handoff" && one.card === null && one.plan === null,
        ),
        PLANS_AT_ONCE,
        async (group) => {
          const index = planned.findIndex((one) => one.id === group.id);
          planned[index] = await this.planned(group);
        },
      );
      const now = store.sorting();
      store.saveSorting({
        at: new Date().toISOString(),
        sorted: [
          ...new Set([...before.sorted, ...unseen.map((one) => one.id)]),
        ],
        groups: keptOf(planned, sorted.groups, now.groups),
        done: now.done,
      });
      this.problem = null;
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
