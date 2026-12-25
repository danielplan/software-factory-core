import assert from "node:assert/strict";
import { test } from "node:test";

import type { Cards } from "../src/cards/cards.ts";
import {
  editTicket,
  moveSignal,
  placeTicket,
  putBack,
} from "../src/extensions/signals/arrange.ts";
import { group } from "./try-out-fixture.ts";
import { acme } from "./sort-fixture.ts";

// What a person does with the tickets: edit, plan next, drag, move a signal
// and put back.

function setup() {
  const { store } = acme();
  store.saveSorting({
    at: null,
    sorted: ["S-0002", "S-0003"],
    done: [],
    groups: [
      group({ topic: "Basket" }),
      group({ id: "G-2", signals: ["S-0003"], topic: "Delivery" }),
    ],
  });
  return store;
}

const groups = (store: ReturnType<typeof setup>) => store.sorting().groups;

test("an edit and Next make a ticket the person's; out of Next it takes its new group", () => {
  const store = setup();
  editTicket(store, "G-1", { title: "Mine", detail: "First.\n\nSecond." });
  assert.partialDeepStrictEqual(groups(store)[0], {
    title: "Mine",
    about: "First.",
    moved: true,
  });
  assert.throws(() => {
    editTicket(store, "G-1", { title: " " });
  }, /needs a title/);
  placeTicket(store, "G-2", { next: true, before: null });
  placeTicket(store, "G-1", { next: true, before: "G-2" });
  assert.deepEqual(store.sorting().next, ["G-1", "G-2"]);
  placeTicket(store, "G-2", { next: false, topic: "Basket", before: "G-1" });
  assert.deepEqual(store.sorting().next, ["G-1"]);
  assert.deepEqual(
    groups(store).map((one) => [one.id, one.topic]),
    [
      ["G-2", "Basket"],
      ["G-1", "Basket"],
    ],
  );
});

test("a signal moves to another ticket or back to waiting; an emptied ticket goes", () => {
  const store = setup();
  const ticket = {
    number: 12,
    url: "https://example.com/12",
    borrowed: false,
    wrote: null,
    theirs: false,
  };
  store.saveSorting({
    ...store.sorting(),
    groups: groups(store).map((one) =>
      one.id === "G-1" ? { ...one, ticket } : one,
    ),
  });
  moveSignal(store, "S-0002", "G-2");
  assert.deepEqual(
    groups(store).map((one) => [one.id, one.signals]),
    [["G-2", ["S-0003", "S-0002"]]],
  );
  assert.deepEqual(store.sorting().closing, [{ number: 12, into: "G-2" }]);
  moveSignal(store, "S-0002", null);
  assert.deepEqual(groups(store)[0]?.signals, ["S-0003"]);
  assert.deepEqual(store.sorting().sorted, ["S-0003"]);
});

test("a dismissed ticket is put back as it was, its issue opened again", async () => {
  const store = setup();
  const sorting = store.sorting();
  const gone = group({
    id: "G-3",
    signals: ["S-0002"],
    ticket: {
      number: 9,
      url: "https://example.com/9",
      borrowed: false,
      wrote: null,
      theirs: false,
    },
  });
  const at = "2026-12-01T10:00:00.000Z";
  store.saveSorting({
    ...sorting,
    groups: sorting.groups.slice(1),
    done: [{ did: "dismissed", id: null, title: "T", at, group: gone }],
  });
  const signal = store.get("signals", "S-0002");
  assert.ok(signal);
  store.put("signals", { ...signal, status: "dismissed" });
  const reopened: number[] = [];
  await putBack(
    store,
    at,
    () =>
      ({
        reopen: (number: number) => {
          reopened.push(number);
          return Promise.resolve();
        },
      }) as unknown as Cards,
  );
  assert.deepEqual(reopened, [9]);
  assert.equal(store.get("signals", "S-0002")?.status, "new");
  assert.equal(groups(store).at(-1)?.id, "G-3");
  assert.deepEqual(store.sorting().done, []);
  await assert.rejects(putBack(store, at, undefined), /cannot be put back/);
});
