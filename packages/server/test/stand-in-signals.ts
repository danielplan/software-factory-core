// Signals' plug without Signals: it keeps what is reported, and has nothing
// else.

import type { KobbleSignal } from "@software-factory/core";

import type { NewSignal, SignalsPlug } from "../src/plugs/signals.ts";

export function standInSignals(reported: NewSignal[]): SignalsPlug {
  return {
    all: () => [],
    get: () => null,
    report: (signals) => {
      reported.push(...signals);
      return signals.map((signal, n): KobbleSignal => ({
        ...signal,
        id: `S-000${String(n + 1)}`,
        already: null,
      }));
    },
    change: (signal) => signal,
    interviews: () => [],
  };
}
