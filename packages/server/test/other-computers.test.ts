import assert from "node:assert/strict";
import { test } from "node:test";

import type { Cards } from "../src/cards/cards.ts";
import { takeOver } from "../src/extensions/signals/others.ts";
import {
  freshOf,
  stillOpen,
} from "../src/extensions/signals/sorter-helpers.ts";
import { TICKET_MARK } from "../src/extensions/signals/ticket-text.ts";
import { writeTicket } from "../src/extensions/signals/sieve-write.ts";
import type { SieveDeps } from "../src/extensions/signals/sieve-deps.ts";
import { acme } from "./sort-fixture.ts";

// A second computer shows the tickets the first one wrote, adds to them, and
// never writes over them.

const SEEN = {
  number: 41,
  title: "The basket is empty later",
  url: null,
  body: `It should still be there.\n\n---\n\nHeard 2 times: the app.\n\n${TICKET_MARK}`,
  labels: ["group: Basket"],
  bug: true,
};
const cards = {
  labelAbout: () => Promise.resolve("cart"),
} as unknown as Cards;

test("another computer's ticket is on the page once, with its group's icon", async () => {
  const { store } = acme();
  await takeOver(store, cards, SEEN);
  await takeOver(store, cards, SEEN);
  const sorting = store.sorting();
  const [one, ...more] = stillOpen(sorting, freshOf(store));
  assert.equal(more.length, 0);
  assert.equal(one?.topic, "Basket");
  assert.equal(one.detail, "It should still be there.");
  assert.equal(one.ticket?.theirs, true);
  assert.equal(sorting.icons?.["Basket"], "cart");
});

test("Sieve adds a signal to it and leaves its words", async () => {
  const { store } = acme();
  await takeOver(store, cards, SEEN);
  const deps = {
    store,
    doing: () => {},
    saved: () => {},
    cards: () => [],
  } as unknown as SieveDeps;
  writeTicket(deps, { ticket: "G-1", signals: ["S-0002"] });
  const [one] = store.sorting().groups;
  assert.deepEqual(one?.signals, ["S-0002"]);
  assert.equal(one.title, SEEN.title);
  assert.throws(
    () => writeTicket(deps, { ticket: "G-1", text: "Other words." }),
    /person has worked/,
  );
});
