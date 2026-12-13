// Keeping the prototypes of open explorations ready, so nobody waits for
// one to start: a prototype runs on once it is made, changed or opened, and
// keeps running while its exploration is open; it stops once the
// exploration is handed off, dropped or kept for later, when nobody used it
// for a long time (a setting, a day unless set), and with the factory. At
// most a few run at once (a setting, 3 unless set): when another starts,
// the one used longest ago stops, never one Doodle is at work on or a
// persona is testing. When the factory starts again, the ones used most
// recently start again by themselves, within that number, in the
// background. One that crashed after it had come up is started again,
// once. When each was last used on this computer is kept beside its copy
// of the code (`<copy>.used`), so the order survives a restart.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import type { KobbleStore } from "@software-factory/core";

import type { PrototypeMode, VersionRun } from "../../prototypes/mode.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import { idleHours, prototypesAtOnce } from "./running-settings.ts";
import { testingNow } from "./test-wait.ts";

const OPEN = new Set(["waiting", "exploring"]);
const BUSY = new Set(["running", "starting"]);

// How often the keeper looks for prototypes to stop.
const LOOK_EVERY_MS = 60_000;
// How long after a crash it starts again.
const AGAIN_AFTER_MS = 2000;
const HOUR_MS = 3_600_000;

// How many of the last lines it printed the kobolds read.
const LINES_TOLD = 15;

export type KeeperOptions = {
  root: string;
  mode: PrototypeMode;
  store: () => KobbleStore;
  testing?: () => TestsPlug | null;
  // Starts a prototype (in its exploration's world), as Open does.
  start: (exploration: string, key: string) => Promise<unknown>;
  // The clock and how often it looks (the tests give their own).
  now?: () => number;
  every?: number;
};

const keyOf = (exploration: string, key: string) => `${exploration}/${key}`;

export class PrototypeKeeper {
  private readonly options: KeeperOptions;
  // When each prototype was last used, as far as this run of the factory
  // knows (else its copy's mark).
  private readonly usedAt = new Map<string, number>();
  // The ones started again after a crash, until someone uses them again.
  private readonly retried = new Set<string>();
  private timer: NodeJS.Timeout | null = null;
  // The starts again after a crash still waiting; none once it closes.
  private readonly again = new Set<NodeJS.Timeout>();

  constructor(options: KeeperOptions) {
    this.options = options;
    options.mode.listen({
      changed: (before, after) => {
        this.changed(before, after);
      },
      crashed: (exploration, key) => {
        this.crashed(exploration, key);
      },
    });
  }

  private now(): number {
    return this.options.now?.() ?? Date.now();
  }

  // Used now: opened, made or changed. Kept beside its copy too.
  used(exploration: string, key: string): void {
    const at = this.now();
    this.usedAt.set(keyOf(exploration, key), at);
    this.retried.delete(keyOf(exploration, key));
    const mark = this.markOf(exploration, key);
    if (!mark) return;
    mkdirSync(dirname(mark), { recursive: true });
    writeFileSync(mark, `${new Date(at).toISOString()}\n`);
  }

  // When it was last used; 0 when never on this computer.
  lastUsed(exploration: string, key: string): number {
    const known = this.usedAt.get(keyOf(exploration, key));
    if (known !== undefined) return known;
    const mark = this.markOf(exploration, key);
    if (!mark || !existsSync(mark)) return 0;
    const at = Date.parse(readFileSync(mark, "utf8").trim());
    return Number.isNaN(at) ? 0 : at;
  }

  private markOf(exploration: string, key: string): string | null {
    try {
      return `${this.options.mode.copyOf(exploration, key).folder}.used`;
    } catch {
      return null;
    }
  }

  // Started in the background, while its exploration is open and the
  // project says how to start a prototype.
  keep(exploration: string, key: string): void {
    const { mode } = this.options;
    if (!this.isOpen(exploration) || !mode.canStart()) return;
    if (BUSY.has(mode.runOf(exploration, key).state)) return;
    this.options.start(exploration, key).catch(() => undefined);
  }

  // After the factory starts: the prototypes of the open explorations used
  // on this computer, the most recently used first, as many as may run at
  // once; then it looks now and then for ones to stop.
  resume(): void {
    const { mode } = this.options;
    if (mode.canStart())
      for (const one of this.lastOnes()) this.keep(one.exploration, one.key);
    this.timer ??= setInterval(() => {
      void this.sweep();
    }, this.options.every ?? LOOK_EVERY_MS);
    this.timer.unref();
  }

  private lastOnes(): { exploration: string; key: string }[] {
    const store = this.store();
    if (!store) return [];
    return store
      .all("explorations")
      .filter((one) => OPEN.has(one.status))
      .flatMap((one) =>
        store.board(one.id).things.flatMap((thing) =>
          thing.kind === "prototype"
            ? [
                {
                  exploration: one.id,
                  key: thing.key,
                  at: this.lastUsed(one.id, thing.key),
                },
              ]
            : [],
        ),
      )
      .filter((one) => one.at > 0)
      .toSorted((a, b) => b.at - a.at)
      .slice(0, prototypesAtOnce(this.options.root));
  }

  // Stops what runs of a closed exploration, and what nobody used for too
  // long.
  async sweep(): Promise<void> {
    const { mode, root } = this.options;
    const hours = idleHours(root);
    for (const run of mode.view()) {
      if (!BUSY.has(run.state) || run.making) continue;
      const key = keyOf(run.idea, run.version);
      if (!this.usedAt.has(key))
        this.usedAt.set(
          key,
          this.lastUsed(run.idea, run.version) || this.now(),
        );
      const idle = this.now() - (this.usedAt.get(key) ?? 0);
      const unused = hours > 0 && idle > hours * HOUR_MS && !this.tested(run);
      if (!this.isOpen(run.idea) || unused)
        await mode.stop(run.idea, run.version).catch(() => undefined);
    }
  }

  close(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    for (const again of this.again) clearTimeout(again);
    this.again.clear();
  }

  private changed(before: VersionRun, after: VersionRun): void {
    const { idea, version } = after;
    if (before.making !== after.making) this.used(idea, version);
    if (after.state === "starting" && before.state !== "starting")
      void this.room(idea, version);
  }

  // Room for one more: the ones used longest ago stop, so no more than the
  // setting run at once.
  async room(exploration: string, key: string): Promise<void> {
    const { mode, root } = this.options;
    const others = mode
      .view()
      .filter(
        (run) =>
          BUSY.has(run.state) &&
          !(run.idea === exploration && run.version === key),
      );
    const over = others.length + 1 - prototypesAtOnce(root);
    if (over <= 0) return;
    const stoppable = others
      .filter((run) => !run.making && !this.tested(run))
      .toSorted(
        (a, b) =>
          this.lastUsed(a.idea, a.version) - this.lastUsed(b.idea, b.version),
      )
      .slice(0, over);
    for (const run of stoppable)
      await mode.stop(run.idea, run.version).catch(() => undefined);
  }

  // A crash after it came up: started again once, while its exploration is
  // open, unless Doodle builds it (it is started again when done).
  private crashed(exploration: string, key: string): void {
    const at = keyOf(exploration, key);
    if (this.retried.has(at)) return;
    if (this.options.mode.runOf(exploration, key).making) return;
    this.retried.add(at);
    const again = setTimeout(() => {
      this.again.delete(again);
      this.keep(exploration, key);
    }, AGAIN_AFTER_MS).unref();
    this.again.add(again);
  }

  private tested(run: VersionRun): boolean {
    const store = this.store();
    const thing = store
      ?.board(run.idea)
      .things.find(
        (one) => one.kind === "prototype" && one.key === run.version,
      );
    return thing?.kind === "prototype"
      ? testingNow(this.options.testing?.() ?? null, thing.tests)
      : false;
  }

  private isOpen(exploration: string): boolean {
    const found = this.store()?.get("explorations", exploration);
    return found !== undefined && found !== null && OPEN.has(found.status);
  }

  private store(): KobbleStore | null {
    try {
      return this.options.store();
    } catch {
      return null;
    }
  }
}

// The prototypes of an exploration that do not start now, each with what
// went wrong and what its start printed last, for Doodle (and for its build,
// asked to change one).
export function notStartingIn(runs: VersionRun[]): string[] {
  return runs
    .filter(
      (run) =>
        run.state === "failed" && !run.making && run.startProblem === null,
    )
    .map((run) => `${run.version}: ${startTrouble(run)}`);
}

export function startTrouble(run: VersionRun): string {
  const lines = run.output.slice(-LINES_TOLD).join("\n").trim();
  const what = run.problem ?? "it stopped without saying why";
  return lines && lines !== what
    ? `${what}\nWhat its start printed last:\n${lines}`
    : what;
}
