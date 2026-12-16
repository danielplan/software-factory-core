import assert from "node:assert/strict";
import { test } from "node:test";

import { inEnvironment } from "./environment.ts";
import { standIn } from "./pretend-claude.ts";
import { wordsSaid } from "./sort-fixture.ts";

// A signal from the first sight to the board, in the environment: Sieve goes
// through the new signals (the AI's reply is the only thing made up), the
// owner hands one thing off, Bolt's plan is made, and a card stands in To do
// on the board that was there, with the signals pointing to it.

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
const PLAN = JSON.stringify({
  title: "The basket is kept for the customer",
  happens: "The basket is empty when a customer comes back.",
  cause: "The basket lives only in the page.",
  change: ["Keep the basket with the customer"],
  check: "A customer comes back and finds the basket as they left it.",
});

test("signals go through Sieve and a hand-off makes a card on Acme's board", async () => {
  // Filing, the words of each of the two signals, then Bolt's plan.
  const { claude } = standIn([
    SIEVE,
    wordsSaid("The basket is empty when people come back", "bug"),
    wordsSaid("Reorder in one tap", "wish"),
    PLAN,
  ]);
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
      "/api/kobble/factory/card?number=54",
    );
    assert.equal(card.title, "The basket is kept for the customer");
    assert.equal(card.column, "To do");
    assert.deepEqual(
      env.store
        .all("cards")
        .filter((one) => one.stage === "todo")
        .map((one) => one.number),
      [48, 49, 54],
    );
    // The signals say where they went.
    for (const id of ["S-0002", "S-0004"]) {
      const signal = env.store.get("signals", id);
      assert.equal(signal?.to, "#54", id);
      assert.equal(signal.status, "fixed", id);
    }
  } finally {
    await env.close();
  }
});
