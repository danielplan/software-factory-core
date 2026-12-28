// What each check costs on this computer: its last runs, kept beside the
// builder's working copies (check-costs.json), and what a new run says
// against them. A check a card made heavier goes back to Bolt, once a card;
// one that is heavy without the card gets a card of its own (heavy-check.ts).
// Nothing waits and nothing is held back: a check that is heavy still counts.

import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { totalmem } from "node:os";
import { join } from "node:path";

import type { Cost } from "../../../program-costs.ts";
import type { CheckResult } from "./checks.ts";

export type CostRun = Cost & { card: number; at: string; ms: number };

type Level = Pick<Cost, "memory" | "cpu">;

type Kept = {
  // The last runs, oldest first.
  runs: CostRun[];
  // The cards it went back to Bolt on.
  sent?: number[];
  // What it cost when it got a card of its own.
  filed?: Level;
};

export type Heavier = { check: string; run: CostRun; usual: Level };
export type Heavy = { check: string; run: CostRun; usual: Level | null };
export type Weighed = {
  // Heavier on this card only: for Bolt, before the push.
  heavier: Heavier[];
  // Heavy without this card: each gets a card.
  heavy: Heavy[];
};

const GB = 1024 ** 3;
const MINUTE = 60_000;
const RUNS = 20;
const KEPT_FOR = 30 * 24 * 60 * MINUTE;
// With fewer runs of other cards, what is usual is not known yet.
const ENOUGH_RUNS = 3;
const FILE = "check-costs.json";

export const costsFileIn = (copies: string) => join(copies, FILE);

export type CostsOptions = {
  file: string;
  card: number;
  now: () => Date;
  // The computer's memory (tests give theirs).
  total?: number;
};

export class CheckCosts {
  private readonly options: CostsOptions;

  constructor(options: CostsOptions) {
    this.options = options;
  }

  // Keeps what the checks cost, and says which are heavy. A check that ran
  // only what had failed before says nothing about the whole.
  weigh(results: CheckResult[]): Weighed {
    const { file, now } = this.options;
    const checks = read(file);
    const weighed: Weighed = { heavier: [], heavy: [] };
    for (const { name, cost, ms = 0, ok, full } of results) {
      if (!cost || !ok || full !== undefined) continue;
      const kept = checks.get(name) ?? { runs: [] };
      checks.set(name, kept);
      const { card } = this.options;
      const run = { ...cost, card, at: now().toISOString(), ms };
      this.judge(name, kept, run, weighed);
      kept.runs = [...kept.runs, run].slice(-RUNS);
    }
    save(file, checks, now());
    return weighed;
  }

  // One run against the other cards' runs before it.
  private judge(
    check: string,
    kept: Kept,
    run: CostRun,
    weighed: Weighed,
  ): void {
    const { card, total = totalmem() } = this.options;
    const others = kept.runs.filter((one) => one.card !== card);
    const usual = usualOf(others);
    const cause = usual && causeOf(run, usual, others);
    if (usual && cause === "card" && !kept.sent?.includes(card)) {
      weighed.heavier.push({ check, run, usual });
      kept.sent = [...(kept.sent ?? []), card].slice(-RUNS);
    }
    if (needsCard(kept, run) && (cause === "main" || run.memory > total / 2)) {
      weighed.heavy.push({ check, run, usual });
      kept.filed = { memory: run.memory, cpu: run.cpu };
    }
  }

  // The checks and what they usually cost here, for Bolt.
  usual(): { check: string; run: CostRun }[] {
    return [...read(this.options.file)].flatMap(([check, { runs }]) => {
      const run = byMemory(runs);
      return run ? [{ check, run: { ...run, ...medians(runs) } }] : [];
    });
  }
}

// The costs of a card's checks; none when they are not kept.
export function costsFor(
  { costs, now = () => new Date() }: { costs?: string; now?: () => Date },
  card: number,
): { costs?: CheckCosts } {
  return costs ? { costs: new CheckCosts({ file: costs, card, now }) } : {};
}

// Whether a heavy run is news: no card was filed yet, it is heavier than
// then, or it was light in between (which this run says, for the next one).
function needsCard(kept: Kept, run: CostRun): boolean {
  if (kept.filed && isHeavier(kept.filed, run)) delete kept.filed;
  return !kept.filed || isHeavier(run, kept.filed);
}

// What made it heavier: main, when another card's last run was too, else
// this card; null when it is not heavier.
function causeOf(
  run: CostRun,
  usual: Level,
  others: CostRun[],
): "card" | "main" | null {
  if (!isHeavier(run, usual)) return null;
  const elsewhere = lastOfEach(others).some((one) => isHeavier(one, usual));
  return elsewhere ? "main" : "card";
}

// Clearly more than before, and enough to matter: other work on the computer
// moves the numbers a little from run to run.
const isHeavier = (run: Level, before: Level) =>
  (run.memory > before.memory * 1.5 && run.memory > before.memory + GB) ||
  (run.cpu > before.cpu * 2 && run.cpu > before.cpu + 2 * MINUTE);

// Each card's last run: one that was heavy may be repaired since.
const lastOfEach = (runs: CostRun[]) => [
  ...new Map(runs.map((run) => [run.card, run])).values(),
];

const usualOf = (runs: CostRun[]): Level | null =>
  runs.length < ENOUGH_RUNS ? null : medians(runs);

const medians = (runs: CostRun[]) => ({
  memory: middle(runs.map((run) => run.memory)),
  cpu: middle(runs.map((run) => run.cpu)),
  ms: middle(runs.map((run) => run.ms)),
});

const middle = (values: number[]) =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

// The run in the middle, by its memory: its largest programs are the usual.
const byMemory = (runs: CostRun[]) =>
  runs.toSorted((a, b) => a.memory - b.memory)[Math.floor(runs.length / 2)];

function read(file: string): Map<string, Kept> {
  if (!existsSync(file)) return new Map();
  try {
    const { checks } = JSON.parse(readFileSync(file, "utf8")) as {
      checks: Record<string, Kept>;
    };
    return new Map(Object.entries(checks));
  } catch {
    return new Map();
  }
}

// A check not run for a month is forgotten: it may be gone.
function save(file: string, checks: Map<string, Kept>, now: Date): void {
  const recent = [...checks].filter(
    ([, { runs }]) =>
      now.getTime() - Date.parse(runs.at(-1)?.at ?? "") < KEPT_FOR,
  );
  writeFileSync(
    `${file}.new`,
    JSON.stringify({ checks: Object.fromEntries(recent) }, null, 2),
  );
  renameSync(`${file}.new`, file);
}
