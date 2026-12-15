import assert from "node:assert/strict";
import { test } from "node:test";

import type { Cards } from "../src/cards/cards.ts";
import { settleExplorations } from "../src/extensions/explorations/hand-off-seen.ts";
import type { ExplorationsView } from "../src/extensions/explorations/views.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The explorations list opens as quickly as one exploration does: only the
// explorations still open look at the board (a done one has nothing to
// settle), and many done ones add no waiting.

test("settling looks at the board for open explorations only", async () => {
  const factory = await explorationsFactory();
  try {
    const open = factory.store.get("explorations", "X-1");
    assert.ok(open);
    factory.store.put("explorations", { ...open, partCards: [1, 2] });
    const done = { ...open, id: "X-90", status: "handed-off" as const };
    factory.store.put("explorations", { ...done, partCards: [3] });
    let reads = 0;
    const cards = {
      list: () => {
        reads += 1;
        return Promise.resolve([]);
      },
    } as unknown as Cards;
    const on = {
      store: () => factory.store,
      cards: () => cards,
      handingOff: () => false,
      settled: () => Promise.resolve(),
    };
    // Only a done exploration asked: the board is not read at all.
    await settleExplorations(on, ["X-90"]);
    assert.equal(reads, 0);
    // An open one asked: one reading, for all asked.
    await settleExplorations(on, ["X-1", "X-90"]);
    assert.equal(reads, 1);
  } finally {
    await factory.close();
  }
});

test("the list with about 30 explorations, most of them done, answers quickly", async () => {
  const factory = await explorationsFactory();
  try {
    const first = factory.store.get("explorations", "X-1");
    assert.ok(first);
    for (let n = 100; n < 130; n += 1)
      factory.store.put("explorations", {
        ...first,
        id: `X-${String(n)}`,
        status: "handed-off",
        partCards: [n],
      });
    const began = performance.now();
    const view = await factory.read<ExplorationsView>(
      "/api/kobble/explorations",
    );
    const took = performance.now() - began;
    assert.ok(view.done.length >= 30);
    assert.ok(took < 200, `the list took ${String(Math.round(took))} ms`);
  } finally {
    await factory.close();
  }
});
