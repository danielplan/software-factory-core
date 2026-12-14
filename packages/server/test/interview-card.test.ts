import assert from "node:assert/strict";
import { test } from "node:test";

import { addToCard, fixSignals } from "../src/extensions/signals/actions.ts";
import type { Cards } from "../src/cards/cards.ts";
import { acme } from "./sort-fixture.ts";

// A card made from an interview carries Sieve's summary and says it is from
// an interview: never the person's words, and never their name.

function interviewSignals() {
  const { store } = acme();
  return {
    store,
    ids: ["S-8001", "S-8002"].map((id, at) => {
      store.put("signals", {
        id,
        type: "feedback",
        source: "interview",
        sourceId: "I-0001",
        customer: null,
        persona: null,
        at: "2026-12-10T09:00:00.000Z",
        text: ["Anna said: I hate the export, it is hidden!", "Anna cried."][
          at
        ],
        status: "new",
        to: null,
        already: null,
        interview: "I-0001",
        summary: ["Export is hard to find", "Saving loses work"][at],
      } as never);
      return id;
    }),
  };
}

test("Hand off makes a card from the summary, 'from an interview'", async () => {
  const { store, ids } = interviewSignals();
  const made: { title: string; body: string }[] = [];
  const cards = {
    create: (title: string, body: string) => {
      made.push({ title, body });
      return Promise.resolve({ number: 77 });
    },
  } as unknown as Cards;
  await fixSignals(store, ids, () => cards);
  const [card] = made;
  assert.match(card?.body ?? "", /Export is hard to find/);
  assert.match(card?.body ?? "", /From an interview/);
  assert.doesNotMatch(card?.body ?? "", /Anna|hate|cried/);
  assert.equal(card?.title, "Export is hard to find");
});

test("Add to #N comments the summary, not the words", async () => {
  const { store, ids } = interviewSignals();
  const said: string[] = [];
  const cards = {
    comment: (_number: number, text: string) => {
      said.push(text);
      return Promise.resolve();
    },
  } as unknown as Cards;
  await addToCard(store, ids, () => cards, 9);
  assert.match(said.join(""), /Saving loses work/);
  assert.doesNotMatch(said.join(""), /Anna|hate|cried/);
});
