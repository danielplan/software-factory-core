// Sieve, the sorter: reads the new signals and suggests what belongs
// together and what to do with each group (guide sorter.md): fix it with
// one card, explore it, dismiss it, or wait. It only suggests; a person
// decides on the Signals page, group by group (decision 0051).
//
// It sorts on its own a little after new signals come in (from a test, the
// live app or the feedback board), and when someone presses Sort again.
// One sort at a time: signals that come in during one are sorted right
// after it. A sort that fails leaves the last suggestions as they were and
// says why in plain words until the next one works.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type {
  Claude,
  Exploration,
  KobbleSignal,
  KobbleStore,
  PersonaTest,
} from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";
import { z } from "zod";

import { Refused } from "../../refused.ts";
import { momentOf } from "./fix-plan.ts";

// What Sieve last suggested, as the store keeps it.
type Sorting = ReturnType<KobbleStore["sorting"]>;
type SortGroup = Sorting["groups"][number];

const TIME_LIMIT_MS = 6 * 60_000;
// How long Sieve waits after new signals come in, so the signals of one
// test or one sync are sorted together.
export const SORT_AFTER_MS = 20_000;
// How many handled signals Sieve is shown, the last first.
const HANDLED_SHOWN = 40;

const answerSchema = z.object({
  groups: z.array(
    z.object({
      title: z.string().trim().min(1).max(120),
      why: z.string().trim().min(1),
      signals: z.array(z.string().trim().min(1)).min(1),
      suggest: z.enum(["fix", "explore", "dismiss", "wait"]),
      exploration: z.string().trim().min(1).nullable().catch(null),
    }),
  ),
});

export type SortInput = {
  signals: { signal: KobbleSignal; test: PersonaTest | null }[];
  explorations: Pick<Exploration, "id" | "title">[];
  handled: KobbleSignal[];
};

function promptOf(input: SortInput): string {
  const signals = input.signals.map(({ signal, test }) => {
    const from = [signal.source, signal.persona].filter(Boolean).join(", ");
    return [
      `${signal.id} (${signal.type}, from ${from}): ${signal.text}`,
      momentOf(signal, test),
    ]
      .filter(Boolean)
      .join("\n");
  });
  const open = input.explorations.map((one) => `${one.id}: ${one.title}`);
  const handled = input.handled.map((one) => {
    const where = one.to ? [one.status, `(${one.to})`] : [one.status];
    return `${where.join(" ")}: ${one.text}`;
  });
  return [
    `The new signals:\n\n${signals.join("\n\n")}`,
    `The open explorations:\n${open.length ? open.join("\n") : "none"}`,
    `Signals handled before, the last first:\n${handled.length ? handled.join("\n") : "none"}`,
  ].join("\n\n");
}

// Sieve's groups, checked: each new signal in one group at most, signals
// it was not given left out, an exploration it was not given dropped, and
// the groups numbered in Sieve's order.
export function groupsOf(said: string, input: SortInput): SortGroup[] {
  let parsed: z.infer<typeof answerSchema>;
  try {
    parsed = answerSchema.parse(
      JSON.parse(said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1)),
    );
  } catch {
    throw new Refused("Sieve's suggestions could not be read. Try again.");
  }
  const given = new Set(input.signals.map(({ signal }) => signal.id));
  const open = new Set(input.explorations.map((one) => one.id));
  const taken = new Set<string>();
  const groups: SortGroup[] = [];
  for (const group of parsed.groups) {
    const signals = group.signals.filter(
      (id) => given.has(id) && !taken.has(id),
    );
    if (signals.length === 0) continue;
    signals.forEach((id) => taken.add(id));
    groups.push({
      id: `G-${String(groups.length + 1)}`,
      title: group.title,
      why: group.why,
      signals,
      suggest: group.suggest,
      exploration:
        group.suggest === "explore" &&
        group.exploration &&
        open.has(group.exploration)
          ? group.exploration
          : null,
    });
  }
  return groups;
}

export async function askSieve(
  options: { claude: Claude; project: string },
  input: SortInput,
): Promise<SortGroup[]> {
  const result = await options.claude.run({
    cwd: options.project,
    prompt: promptOf(input),
    readOnly: true,
    tools: ["Read", "Grep", "Glob"],
    deny: ["Read(**/.env*)"],
    instructions: readFileSync(join(guidesFolder, "sorter.md"), "utf8"),
    session: { id: randomUUID(), resume: false },
    once: true,
    timeLimitMs: TIME_LIMIT_MS,
    onActivity: () => {},
  });
  if (!result.ok)
    throw new Refused(
      `Sieve could not sort them: ${result.error ?? "no reason given"}.`,
    );
  return groupsOf(result.text, input);
}

// The groups as they stand now: only the signals still new, and only the
// groups with one left.
function stillOpen(sorting: Sorting, fresh: Set<string>): SortGroup[] {
  return sorting.groups
    .map((group) => ({
      ...group,
      signals: group.signals.filter((id) => fresh.has(id)),
    }))
    .filter((group) => group.signals.length > 0);
}

export type SortingView = {
  // Sieve is sorting now.
  sorting: boolean;
  // When it last sorted; none before the first time.
  at: string | null;
  groups: SortGroup[];
  // The new signals no sort has looked at yet.
  unsorted: number;
  problem: string | null;
};

type SorterOptions = {
  claude: Claude;
  project: string;
  // The records, or null before the factory is made.
  store: () => KobbleStore | null;
  // What Sieve is given beside the signals (other extensions' plugs).
  explorations: () => Exploration[];
  test: (id: string) => PersonaTest | null;
  // Something changed for the page (a sort began, ended or failed).
  changed: () => void;
  afterMs?: number;
};

export class Sorter {
  private running: Promise<void> | null = null;
  private again = false;
  private problem: string | null = null;
  private timer: NodeJS.Timeout | null = null;
  private readonly options: SorterOptions;

  constructor(options: SorterOptions) {
    this.options = options;
  }

  // New signals came in: a sort a little later, so the ones that come
  // together are sorted together.
  heard(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.sort();
    }, this.options.afterMs ?? SORT_AFTER_MS);
    this.timer.unref();
  }

  close(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  // Sorts all the new signals now; during a sort, once more right after.
  sort(): Promise<void> {
    if (this.running) {
      this.again = true;
      return this.running;
    }
    this.running = this.once().finally(() => {
      this.running = null;
      if (this.again) {
        this.again = false;
        void this.sort();
      }
    });
    this.options.changed();
    return this.running;
  }

  view(): SortingView {
    const store = this.options.store();
    const fresh = (store?.all("signals") ?? []).filter(
      (one) => one.status === "new",
    );
    let sorting: Sorting | null = null;
    try {
      sorting = store?.sorting() ?? null;
    } catch {
      // Suggestions that do not fit read as none: the next sort writes them.
    }
    const sorted = new Set(sorting?.sorted ?? []);
    return {
      sorting: this.running !== null,
      at: sorting?.at ?? null,
      groups: sorting
        ? stillOpen(sorting, new Set(fresh.map((one) => one.id)))
        : [],
      unsorted: fresh.filter((one) => !sorted.has(one.id)).length,
      problem: this.problem,
    };
  }

  // "Not now" on a group: it leaves the suggestions; its signals stay new
  // and wait, sorted again with the next Sort again.
  setAside(id: string): void {
    const store = this.options.store();
    if (!store) throw new Refused("There is no factory yet.");
    const sorting = store.sorting();
    if (!sorting.groups.some((group) => group.id === id))
      throw new Refused(`There is no suggestion “${id}”.`);
    store.saveSorting({
      ...sorting,
      groups: sorting.groups.filter((group) => group.id !== id),
    });
  }

  private async once(): Promise<void> {
    const store = this.options.store();
    if (!store) return;
    const all = store.all("signals");
    const fresh = all.filter((one) => one.status === "new");
    try {
      const groups =
        fresh.length === 0
          ? []
          : await askSieve(
              { claude: this.options.claude, project: this.options.project },
              {
                signals: fresh.map((signal) => ({
                  signal,
                  test: signal.step
                    ? this.options.test(signal.step.test)
                    : null,
                })),
                explorations: this.options
                  .explorations()
                  .filter((one) =>
                    ["waiting", "exploring"].includes(one.status),
                  ),
                handled: all
                  .filter((one) => one.status !== "new")
                  .sort((a, b) => b.at.localeCompare(a.at))
                  .slice(0, HANDLED_SHOWN),
              },
            );
      store.saveSorting({
        at: new Date().toISOString(),
        sorted: fresh.map((one) => one.id),
        groups,
      });
      this.problem = null;
    } catch (error) {
      this.problem =
        error instanceof Refused
          ? error.message
          : `Sieve stopped: ${String(error)}`;
    } finally {
      this.options.changed();
    }
  }
}
