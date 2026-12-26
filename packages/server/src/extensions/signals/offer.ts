// Signals' plug (`signals`): the signals there are, and new ones reported.

import { alreadyFor, type KobbleStore } from "@software-factory/core";

import type { IdeasPlug } from "../../plugs/ideas.ts";
import type { SignalsPlug } from "../../plugs/signals.ts";

// The signals, as other extensions reach them: new ones get their id and
// the "already" check against the explorations (Explorations' plug) and the
// signals there are.
export function signalsOffer(
  store: () => KobbleStore,
  ideas: () => IdeasPlug | null,
): SignalsPlug {
  return {
    all: () => store().all("signals"),
    get: (id) => store().get("signals", id),
    report: (reported) => {
      const records = store();
      const explorations = ideas()?.all() ?? [];
      const signals = records.all("signals");
      return reported.map((one) => {
        const signal = records.put("signals", {
          ...one,
          id: records.nextId("signals"),
          already: alreadyFor(one.text, explorations, signals),
        });
        signals.push(signal);
        return signal;
      });
    },
    change: (signal) => store().put("signals", signal),
    interviews: () => store().all("interviews"),
  };
}
