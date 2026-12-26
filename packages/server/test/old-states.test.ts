import assert from "node:assert/strict";
import { test } from "node:test";

import type { KobbleSignal, KobbleStore } from "@software-factory/core";

import type { SignalsPlug } from "../src/plugs/signals.ts";
import { moveOldStates } from "../src/extensions/explorations/old-states.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The Waiting list and Later are gone: what an earlier version left in
// either is moved on once.

function signalsOn(kept: KobbleSignal[]): SignalsPlug {
  return {
    all: () => kept,
    get: (id) => kept.find((one) => one.id === id) ?? null,
    report: (made) =>
      made.map((one) => {
        const signal = {
          ...one,
          id: `S-${String(kept.length + 100)}`,
          already: null,
        } as KobbleSignal;
        kept.push(signal);
        return signal;
      }),
    interviews: () => [],
    change: (signal) => {
      const at = kept.findIndex((one) => one.id === signal.id);
      kept[at] = signal;
      return signal;
    },
  };
}

function leave(store: KobbleStore, id: string, status: "waiting" | "later") {
  const one = store.get("explorations", id);
  assert.ok(one);
  store.put("explorations", { ...one, status });
}

test("an exploration that waited becomes a signal; one kept for later is handed off as Planned", async () => {
  const factory = await explorationsFactory();
  try {
    const { store } = factory;
    // X-3 waits with its idea and no signal; X-2 is kept for later.
    leave(store, "X-3", "waiting");
    leave(store, "X-2", "later");
    const kept: KobbleSignal[] = [];
    const planned: string[] = [];
    const said = await moveOldStates({
      store: () => store,
      signals: () => signalsOn(kept),
      plan: (id) => {
        planned.push(`${id} ${store.get("explorations", id)?.status ?? ""}`);
        return Promise.resolve();
      },
    });
    assert.equal(said, "Moved on 1 waiting and 1 kept-for-later explorations.");
    assert.equal(store.get("explorations", "X-3"), null);
    assert.equal(kept.length, 1);
    assert.deepEqual([kept[0]?.source, kept[0]?.type], ["note", "idea"]);
    // It was open again while it was handed off.
    assert.deepEqual(planned, ["X-2 exploring"]);
    // Nothing is left to move: nothing is said.
    assert.equal(
      await moveOldStates({
        store: () => store,
        signals: () => signalsOn(kept),
        plan: () => Promise.resolve(),
      }),
      null,
    );
  } finally {
    await factory.close();
  }
});

test("a kept-for-later exploration whose card cannot be made yet stays as it was", async () => {
  const factory = await explorationsFactory();
  try {
    leave(factory.store, "X-2", "later");
    const said = await moveOldStates({
      store: () => factory.store,
      signals: () => signalsOn([]),
      plan: () => Promise.reject(new Error("No board connected.")),
    });
    assert.equal(said, null);
    assert.equal(factory.store.get("explorations", "X-2")?.status, "later");
  } finally {
    await factory.close();
  }
});
