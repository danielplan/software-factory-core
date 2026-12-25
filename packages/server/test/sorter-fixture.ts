// The sorter over a store, with the plugs it needs, for the tests.

import type { Claude, KobbleStore } from "@software-factory/core";

import { Sorter } from "../src/extensions/signals/sorter.ts";

type Options = ConstructorParameters<typeof Sorter>[0];

export function sorterOn(
  store: KobbleStore,
  factory: string,
  claude: Claude,
  over: Partial<Options> = {},
): Sorter {
  return new Sorter({
    claude,
    project: factory,
    factory,
    store: () => store,
    report: (signals) =>
      signals.map((one) =>
        store.put("signals", {
          ...one,
          id: store.nextId("signals"),
          already: null,
        }),
      ),
    explorations: () => store.all("explorations"),
    cards: () => [
      { number: 41, title: "Basket", stage: "todo", closed: false },
    ],
    test: () => null,
    changed: () => undefined,
    ...over,
  });
}
