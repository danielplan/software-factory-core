// Sieve tries a bug out itself (card #674): once a new thing is sorted as a
// bug, or when the team asks (Try it out, Try again), Sieve opens the product
// in a copy of its own, does what the person did, and writes down what it
// found (guide try-out.md, the `try-out` skill). One at a time, in the
// background, and never while the builder is at work. The result is kept on
// the thing beside its quotes (core try-out.ts): Seen, Not seen, or Could not
// try. Other bugs it found are listed under it and become signals only when
// the team adds them. It never changes the product's code, never uses real
// data, and has 15 minutes, then writes what it has.

import { randomUUID } from "node:crypto";

import {
  type Claude,
  type KobbleSignal,
  type KobbleStore,
  type PersonaTest,
  type TryOut,
  tryingOut,
} from "@software-factory/core";

import {
  type Browser,
  type BrowserWish,
  TestProblem,
} from "../../kobble/browser.ts";
import type { NewSignal } from "../../plugs/signals.ts";
import { CopyProblem, type TryCopy, type WorkPlug } from "../../plugs/work.ts";
import { Refused } from "../../refused.ts";
import type { SortGroup } from "./sorter-helpers.ts";
import {
  couldNot,
  keepPictures,
  otherText,
  progressOf,
  resultOf,
} from "./try-out-read.ts";
import { converse, TRY_OUT_LIMIT_MS } from "./try-out-converse.ts";
import { tryOutPrompt } from "./try-out-prompt.ts";

// How often it looks whether the builder is done.
const BUILDER_WAIT_MS = 15_000;

export type TryOutOptions = {
  claude: Claude;
  project: string;
  store: () => KobbleStore | null;
  work: () => Pick<WorkPlug, "busy" | "inCopy"> | null;
  browser: (wish?: BrowserWish) => Promise<Browser>;
  test: (id: string) => PersonaTest | null;
  // New signals, as Signals keeps them (a bug the team adds).
  report: (signals: NewSignal[]) => KobbleSignal[];
  // The page's state changed.
  changed: () => void;
  // A try-out ended with a result: a clear bug may go by itself now.
  tried?: (id: string) => void;
  now?: () => Date;
  sleep?: (ms: number) => Promise<void>;
  waitMs?: number;
  limitMs?: number;
};

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export class TryOuts {
  private readonly options: TryOutOptions;
  private readonly queue: string[] = [];
  private draining: Promise<void> | null = null;
  // The thing at work now, and the conversation to stop.
  private at: { id: string; session: string } | null = null;
  private readonly stopped = new Set<string>();
  // What each thing showed before it was asked again, given back on Stop.
  private readonly before = new Map<string, TryOut | null>();

  constructor(options: TryOutOptions) {
    this.options = options;
  }

  private records(): KobbleStore {
    const store = this.options.store();
    if (!store) throw new Refused("There is no factory yet.");
    return store;
  }

  private now(): string {
    return (this.options.now ?? (() => new Date()))().toISOString();
  }

  private group(id: string): SortGroup | null {
    return (
      this.records()
        .sorting()
        .groups.find((one) => one.id === id) ?? null
    );
  }

  // Keeps what a thing shows; a thing that is gone since (handed off,
  // dismissed) keeps nothing.
  private set(id: string, tryOut: TryOut | null): void {
    const store = this.records();
    const sorting = store.sorting();
    if (!sorting.groups.some((one) => one.id === id)) return;
    store.saveSorting({
      ...sorting,
      groups: sorting.groups.map((one) =>
        one.id === id ? { ...one, tryOut } : one,
      ),
    });
    this.options.changed();
  }

  // Try it out (or Try again): waits its turn, then goes. Only a bug; one
  // already trying is refused.
  start(id: string): TryOut {
    const group = this.group(id);
    if (!group) throw new Refused(`There is no signal “${id}”.`);
    if (group.type !== "bug")
      throw new Refused("Only a bug is tried out: a wish or feedback is not.");
    if (tryingOut(group.tryOut))
      throw new Refused("Sieve is trying this one out already.");
    this.before.set(id, group.tryOut);
    this.stopped.delete(id);
    const waiting = progressOf("waiting", this.now());
    this.set(id, waiting);
    this.queue.push(id);
    this.drain();
    return waiting;
  }

  // Tried out by itself after a run: each clear bug not tried yet, whoever
  // said it, as it goes to the factory once seen; and each other new bug from
  // people's own words (not a whole interview's, not one Sieve itself found
  // on the way). A thing that cannot start is left, never an error to the run.
  auto(fresh: string[]): void {
    const clear = this.records()
      .sorting()
      .groups.filter((one) => one.way === "clear")
      .map((one) => one.id);
    for (const id of new Set([...fresh, ...clear])) {
      const group = this.group(id);
      if (!group || group.type !== "bug" || group.tryOut) continue;
      if (group.way !== "clear" && !this.inOwnWords(group.signals)) continue;
      try {
        this.start(id);
      } catch {
        // Not tried by itself; the team can still press Try it out.
      }
    }
  }

  private inOwnWords(ids: string[]): boolean {
    return ids
      .flatMap((one) => this.records().get("signals", one) ?? [])
      .some((one) => one.source !== "interview" && !one.foundBy);
  }

  // Stop: takes it out of the line, or ends the try-out at work; the thing
  // shows what it did before.
  stop(id: string): void {
    const group = this.group(id);
    if (!group || !tryingOut(group.tryOut)) return;
    this.stopped.add(id);
    const at = this.queue.indexOf(id);
    if (at !== -1) {
      this.queue.splice(at, 1);
      this.give(id);
      return;
    }
    if (this.at?.id === id) this.options.claude.interrupt?.(this.at.session);
  }

  // What it showed before this try-out began.
  private give(id: string): void {
    this.set(id, this.before.get(id) ?? null);
    this.before.delete(id);
    this.stopped.delete(id);
  }

  // A try-out left waiting or running when the factory stopped did not
  // finish: it says so.
  recover(): void {
    const store = this.options.store();
    if (!store) return;
    const sorting = store.sorting();
    if (!sorting.groups.some((one) => tryingOut(one.tryOut))) return;
    store.saveSorting({
      ...sorting,
      groups: sorting.groups.map((one) =>
        tryingOut(one.tryOut)
          ? {
              ...one,
              tryOut: couldNot(
                "The factory stopped before Sieve could finish trying it out.",
                this.now(),
              ),
            }
          : one,
      ),
    });
  }

  // Waits for every try-out asked so far (for the tests).
  async settled(): Promise<void> {
    while (this.draining) await this.draining;
  }

  private drain(): void {
    this.draining ??= (async () => {
      for (let id = this.queue.shift(); id; id = this.queue.shift())
        await this.one(id);
    })().finally(() => {
      this.draining = null;
    });
  }

  private async one(id: string): Promise<void> {
    try {
      if (await this.untilBuilderIsFree(id)) await this.work(id);
      if (this.stopped.has(id)) this.give(id);
    } catch (error) {
      if (this.stopped.has(id)) this.give(id);
      else this.set(id, couldNot(whyOf(error), this.now()));
    } finally {
      this.at = null;
      this.before.delete(id);
      this.stopped.delete(id);
    }
  }

  // The try-out itself, once it is its turn.
  private async work(id: string): Promise<void> {
    this.at = { id, session: randomUUID() };
    this.set(id, progressOf("running", this.now()));
    const result = await this.tryIt(id, this.at.session);
    if (this.stopped.has(id)) return;
    this.set(id, result);
    this.options.tried?.(id);
  }

  // Never slows a build: it waits while the builder is at work.
  private async untilBuilderIsFree(id: string): Promise<boolean> {
    const sleep =
      this.options.sleep ??
      ((ms: number) => new Promise<void>((done) => setTimeout(done, ms)));
    while (this.options.work()?.busy()) {
      if (this.stopped.has(id)) return false;
      await sleep(this.options.waitMs ?? BUILDER_WAIT_MS);
    }
    return !this.stopped.has(id);
  }

  private async tryIt(id: string, session: string): Promise<TryOut> {
    const work = this.options.work();
    if (!work)
      throw new CopyProblem("There is no factory to start the product in.");
    const store = this.records();
    const group = this.group(id);
    if (!group) throw new Refused("The signal is gone.");
    const heard = group.signals.flatMap((one) => {
      const signal = store.get("signals", one);
      return signal
        ? [
            {
              signal,
              test: signal.step ? this.options.test(signal.step.test) : null,
            },
          ]
        : [];
    });
    return await work.inCopy((copy) =>
      this.inCopy({ group, heard, copy, session }),
    );
  }

  private async inCopy(on: {
    group: SortGroup;
    heard: { signal: KobbleSignal; test: PersonaTest | null }[];
    copy: TryCopy;
    session: string;
  }): Promise<TryOut> {
    const { group, heard, copy, session } = on;
    const browser = await this.options.browser({ saveIn: copy.path });
    try {
      if (this.stopped.has(group.id)) throw new Refused("Stopped.");
      const said = await converse(this.options.claude, {
        prompt: tryOutPrompt(group, heard, copy),
        session,
        copy,
        browser,
        limitMs: this.options.limitMs ?? TRY_OUT_LIMIT_MS,
        stopped: () => this.stopped.has(group.id),
      });
      return keepPictures(
        resultOf(said, this.now()),
        copy.shots,
        this.records().root,
        group.id,
      );
    } finally {
      browser.close();
    }
  }

  // The team adds a bug Sieve found on the way: a signal of its own (a note
  // of type bug, marked as found by Sieve), and the list shows it added.
  add(id: string, other: string): KobbleSignal {
    const group = this.group(id);
    const tryOut = group?.tryOut;
    const found = tryOut?.others.find((one) => one.id === other);
    if (!group || !tryOut || !found)
      throw new Refused("There is no such bug to add.");
    if (found.added) throw new Refused("It is added already.");
    const [signal] = this.options.report([
      {
        type: "bug",
        source: "note",
        sourceId: null,
        customer: null,
        persona: null,
        at: this.now(),
        text: otherText(found),
        status: "new",
        to: null,
        foundBy: "sieve",
      },
    ]);
    if (!signal) throw new Refused("The signal could not be added.");
    this.set(id, {
      ...tryOut,
      others: tryOut.others.map((one) =>
        one.id === other ? { ...one, added: true } : one,
      ),
    });
    return signal;
  }
}

// Why a try-out could not go on, in plain words.
function whyOf(error: unknown): string {
  return error instanceof CopyProblem ||
    error instanceof Refused ||
    error instanceof TestProblem
    ? error.message
    : `Sieve stopped: ${messageOf(error)}`;
}
