// Sieve on the Signals page: goes through the new signals only when the
// team presses Go through them (sort.ts), one run at a time, and asks Bolt
// for a plan for every thing to hand off before showing them, a few at a
// time; so Hand off makes the card at once. Then what the team does with
// each thing: hand it off (a new card with Bolt's plan, or the signals
// added to the open card it is the same as), explore it, dismiss it, or
// move it to another kind with the menu (to Hand off: Bolt plans it then).
// What was done is listed under Done. New signals after that: Sieve goes
// through only those when asked, adding each to a thing already there or
// making a new thing among them; what is there and Done stay. A run that
// fails keeps what there was and says why.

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
import {
  addToCard,
  dismissSignals,
  exploreSignals,
  fixSignals,
  handOffToIssue,
} from "./actions.ts";
import { issuesOf } from "./issue-acts.ts";
import { type FixPlan, type Heard, planText } from "./fix-plan.ts";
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

type Kind = SortGroup["kind"];
type Done = Sorting["done"][number];

export type SortingView = {
  // Sieve is going through them now (Bolt's plans included).
  sorting: boolean;
  // When it last went through them; none before the first time.
  at: string | null;
  groups: SortGroup[];
  // The things Bolt is planning now, moved to Hand off.
  planning: string[];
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
  // Bolt's quick, read-only plan for signals (fix-plan.ts).
  plan: (heard: Heard[]) => Promise<FixPlan>;
  // Something changed for the page.
  changed: () => void;
  // Done before Sieve reads the signals (the board's Backlog read in).
  prepare?: () => Promise<void>;
};

// The things as they stand now: only the signals still new, and only the
// things with one left.
function stillOpen(sorting: Sorting, fresh: Set<string>): SortGroup[] {
  return sorting.groups
    .map((group) => ({
      ...group,
      signals: group.signals.filter((id) => fresh.has(id)),
    }))
    .filter((group) => group.signals.length > 0);
}

// What a person did while Sieve read is kept: a thing done is gone (and
// in Done), a thing moved keeps its kind. The new things stay.
function keptOf(
  planned: SortGroup[],
  made: SortGroup[],
  current: SortGroup[],
): SortGroup[] {
  const added = new Set(made.map((one) => one.id));
  const now = new Map(current.map((one) => [one.id, one]));
  return planned.flatMap((one) => {
    if (added.has(one.id)) return [one];
    const still = now.get(one.id);
    return still ? [{ ...one, kind: still.kind, moved: still.moved }] : [];
  });
}

// Each of the items, at most `size` at once.
async function inBatches<T>(
  items: T[],
  size: number,
  each: (item: T) => Promise<void>,
): Promise<void> {
  for (let at = 0; at < items.length; at += size)
    await Promise.all(items.slice(at, at + size).map(each));
}

export class Sorter {
  private running: Promise<void> | null = null;
  private problem: string | null = null;
  private readonly planning = new Set<string>();
  private readonly options: SorterOptions;

  constructor(options: SorterOptions) {
    this.options = options;
  }

  private records(): KobbleStore {
    const store = this.options.store();
    if (!store) throw new Refused("There is no factory yet.");
    return store;
  }

  private fresh(): Set<string> {
    return new Set(
      (this.options.store()?.all("signals") ?? [])
        .filter((one) => one.status === "new")
        .map((one) => one.id),
    );
  }

  view(): SortingView {
    const sorting = this.options.store()?.sorting() ?? null;
    const fresh = this.fresh();
    const sorted = new Set(sorting?.sorted ?? []);
    return {
      sorting: this.running !== null,
      at: sorting?.at ?? null,
      groups: sorting ? stillOpen(sorting, fresh) : [],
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

  // The menu: the thing moves to another kind. Later goes to the end; Hand
  // off has Bolt plan it now, unless it goes to an open card.
  move(id: string, kind: Kind): void {
    const group = this.thing(id);
    this.change((groups) => {
      const moved = { ...group, kind, moved: true };
      const others = groups.filter((one) => one.id !== id);
      if (kind === "later") return [...others, moved];
      return groups.map((one) => (one.id === id ? moved : one));
    });
    if (kind === "handoff" && group.card === null && group.plan === null)
      void this.planOne(group);
  }

  // Hand off: the signals added to the open card it is the same as (the
  // issues among them moved into it), or the oldest issue in it moved to
  // To do (no new card), or a new card in To do; with Bolt's plan as its
  // agreed plan.
  async handOff(id: string, cards: () => Cards): Promise<Done> {
    const group = this.thing(id);
    const store = this.records();
    const issues = issuesOf(
      group.signals.flatMap((one) => store.get("signals", one) ?? []),
    );
    if (group.card !== null) {
      await addToCard(store, group.signals, cards, group.card);
      return this.finish(
        group,
        issues.length > 0 ? "moved" : "added",
        `#${String(group.card)}`,
      );
    }
    const plan = group.plan;
    if (issues.length > 0) {
      const { card } = await handOffToIssue(
        store,
        group.signals,
        cards,
        plan ? planText(plan) : null,
      );
      return this.finish(group, "card", `#${String(card)}`);
    }
    const [first] = await fixSignals(
      store,
      group.signals,
      cards,
      plan ? { title: plan.title, text: planText(plan) } : null,
    );
    return this.finish(group, "card", first?.to ?? null);
  }

  explore(id: string, ideas: IdeasPlug | null): Done {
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
    await dismissSignals(
      this.records(),
      group.signals,
      cards ? { cards, why: group.why } : undefined,
    );
    return this.finish(group, "dismissed", null);
  }

  // The thing leaves, and the Done line says what became of it.
  private finish(group: SortGroup, did: Done["did"], to: string | null): Done {
    const done: Done = { did, id: to, title: group.title };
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
      return { ...group, plan: await this.options.plan(this.heard(group)) };
    } catch {
      return group;
    }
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
        .filter((one) => ["waiting", "exploring"].includes(one.status)),
      cards: this.options.cards(),
      handled: handledOf(all),
      things: things.map(({ id, title, kind }) => ({ id, title, kind })),
    };
  }

  private async once(): Promise<void> {
    await this.options.prepare?.();
    const store = this.options.store();
    if (!store) return;
    const all = store.all("signals");
    const before = store.sorting();
    const fresh = new Set(
      all.filter((one) => one.status === "new").map((one) => one.id),
    );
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
    } catch (error) {
      this.problem =
        error instanceof Refused
          ? error.message
          : `Sieve stopped: ${String(error)}`;
    }
  }
}
