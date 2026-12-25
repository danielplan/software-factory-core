import assert from "node:assert/strict";
import { test } from "node:test";

import { inEnvironment } from "./environment.ts";
import { sieving, writes } from "./pretend-sieve.ts";

// A signal from the first sight to the board, in the environment: Sieve goes
// through the new signals (what the agent asks of its tools is the only thing
// made up), its tickets go on the board that was there, the owner hands one
// off, and it stands in To do with the signals pointing to it.

const SIEVE = JSON.stringify({
  things: [
    {
      title: "The basket is empty when people come back",
      why: "Two people lost their basket overnight.",
      signals: ["S-0002", "S-0004"],
      type: "bug",
      card: null,
      exploration: null,
    },
    {
      title: "Reorder in one tap",
      why: "Bruno and the assistant both ask for it.",
      signals: ["S-0005", "S-0007"],
      type: "wish",
      card: null,
      exploration: null,
    },
  ],
});
test("signals go through Sieve and a hand-off makes a card on Acme's board", async () => {
  const { claude } = sieving([writes(SIEVE)]);
  const env = await inEnvironment(claude);
  try {
    type Sorting = {
      sorting: { sorting: boolean; groups: { id: string }[] };
    };
    const signals = () => env.read<Sorting>("/api/kobble/signals");
    await env.press("/api/kobble/signals/sort");
    let view = await signals();
    while (view.sorting.sorting) {
      await new Promise((done) => setTimeout(done, 10));
      view = await signals();
    }
    assert.deepEqual(
      view.sorting.groups.map((group) => group.id),
      ["G-1", "G-2"],
    );
    const handed = await env.press("/api/kobble/signals/group/handoff", {
      group: "G-1",
    });
    assert.equal(handed.status, 200, JSON.stringify(handed.body));

    // The card is on the board that was there, in To do, after Acme's own.
    const card = await env.read<{ title: string; column: string }>(
      "/api/kobble/factory/card?number=57",
    );
    assert.equal(card.title, "The basket is empty when people come back");
    assert.equal(card.column, "To do");
    assert.deepEqual(
      env.store
        .all("cards")
        .filter((one) => one.stage === "todo")
        .map((one) => one.number),
      [48, 49, 57],
    );
    // The signals say where they went.
    for (const id of ["S-0002", "S-0004"]) {
      const signal = env.store.get("signals", id);
      assert.equal(signal?.to, "#57", id);
      assert.equal(signal.status, "fixed", id);
    }
  } finally {
    await env.close();
  }
});
