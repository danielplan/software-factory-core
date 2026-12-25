// What the tests of Sieve start from: the example's signals and pretend plugs.

import type { SieveDeps } from "../src/extensions/signals/sieve-deps.ts";
import { acme } from "./sort-fixture.ts";

export function setup(over: Partial<SieveDeps> = {}) {
  const { store, factory } = acme();
  const deps: SieveDeps = {
    store,
    project: factory,
    factory,
    cards: () => [
      { number: 41, title: "The basket", stage: "done", closed: false },
    ],
    explorations: () => [
      { id: "X-1", title: "A basket that stays", status: "exploring" },
    ],
    report: (signals) =>
      signals.map((one) =>
        store.put("signals", {
          ...one,
          id: store.nextId("signals"),
          already: null,
        }),
      ),
    history: () => Promise.resolve(""),
    board: true,
    saved: () => {},
    doing: () => {},
    stopped: () => false,
    ...over,
  };
  return { deps, store, factory };
}
