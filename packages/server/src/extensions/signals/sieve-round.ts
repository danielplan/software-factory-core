// One round of Sieve going through what waits (Go through them): what waits
// when it starts, how far it is, what it is doing, and Stop. An interview
// counts as one. Everything it places is saved as it goes, so a round that
// stops or fails keeps what there was; the texts it read through are marked
// read only when it ends well.

import { randomUUID } from "node:crypto";

import type { Claude, Interview, KobbleStore } from "@software-factory/core";

import type { SieveDeps } from "./sieve-deps.ts";
import { runSieve } from "./sieve-run.ts";
import { freshOf } from "./sorter-helpers.ts";

// The texts Sieve still has to take signals out of.
export const textsWaiting = (store: KobbleStore | null): Interview[] =>
  (store?.all("interviews") ?? []).filter(
    (one) =>
      one.text !== "" && (one.state === "reading" || one.state === "failed"),
  );

// The new signals Sieve has not gone through yet.
export function unsortedOf(store: KobbleStore | null): string[] {
  const sorted = new Set(store?.sorting().sorted ?? []);
  return [...freshOf(store)].filter((id) => !sorted.has(id));
}

export type Progress = { done: number; of: number };

export class Round {
  private readonly session = randomUUID();
  private words: string | null = null;
  private stop = false;
  private readonly store: KobbleStore;
  // What waited when it began: single signals, and texts.
  private readonly signals: string[];
  private readonly texts: string[];

  constructor(store: KobbleStore) {
    this.store = store;
    this.texts = textsWaiting(store).map((one) => one.id);
    const fromText = new Set(this.texts);
    this.signals = unsortedOf(store).filter((id) => {
      const from = store.get("signals", id)?.interview;
      return !from || !fromText.has(from);
    });
  }

  get empty(): boolean {
    return this.signals.length + this.texts.length === 0;
  }

  get stopped(): boolean {
    return this.stop;
  }

  get doing(): string | null {
    return this.words;
  }

  // How many of what waited are done.
  progress(): Progress {
    const left = new Set(unsortedOf(this.store));
    const waiting = new Set(textsWaiting(this.store).map((one) => one.id));
    const textDone = (id: string): boolean => {
      if (!waiting.has(id)) return true;
      const made = this.store.get("interviews", id)?.signals ?? [];
      return made.length > 0 && made.every((one) => !left.has(one));
    };
    return {
      done:
        this.signals.filter((id) => !left.has(id)).length +
        this.texts.filter(textDone).length,
      of: this.signals.length + this.texts.length,
    };
  }

  // Stop was pressed: its tools refuse, and its turn is cut short.
  halt(claude: Claude): void {
    this.stop = true;
    claude.interrupt?.(this.session);
  }

  async run(
    claude: Claude,
    deps: Omit<SieveDeps, "doing" | "stopped">,
  ): Promise<void> {
    const sorting = this.store.sorting();
    this.store.saveSorting({ ...sorting, last: [] });
    await runSieve(
      claude,
      {
        ...deps,
        doing: (words) => {
          this.words = words;
          deps.saved();
        },
        stopped: () => this.stop,
      },
      this.session,
    );
    if (this.stop) return;
    for (const id of this.texts) {
      const interview = this.store.get("interviews", id);
      if (interview)
        this.store.put("interviews", {
          ...interview,
          state: "read",
          problem: null,
        });
    }
  }
}
