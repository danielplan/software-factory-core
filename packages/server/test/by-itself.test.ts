import assert from "node:assert/strict";
import { test } from "node:test";

import { sortGroupSchema } from "../../core/src/kobble/sort-schemas.ts";
import type { Cards } from "../src/cards/cards.ts";
import {
  goByItself,
  takeBack,
  waitsFor,
  withWaits,
} from "../src/extensions/signals/by-itself.ts";
import { acme } from "./sort-fixture.ts";

// A clear bug goes to the factory by itself once its try-out saw it; with
// any condition missing it waits and says which; taken back, it stays.

const AT = "2026-12-20T10:00:00.000Z";

const clear = (over: Record<string, unknown> = {}) =>
  sortGroupSchema.parse({
    id: "G-1",
    title: "The basket is empty later",
    why: "Breaks a promise.",
    signals: ["S-0001"],
    kind: "handoff",
    type: "bug",
    way: "clear",
    agreed: "shop/BLUEPRINT.md",
    card: null,
    exploration: null,
    moved: false,
    tryOut: { state: "seen", at: AT },
    ticket: {
      number: 41,
      url: null,
      borrowed: false,
      wrote: null,
      theirs: false,
    },
    ...over,
  });

test("each condition missing keeps it waiting, and says which", () => {
  assert.equal(waitsFor(clear(), []), null);
  // The page reads no null: a ready one says nothing.
  assert.equal("waits" in (withWaits([clear()])[0] ?? {}), false);
  for (const [over, why] of [
    [{ tryOut: null }, "notTried"],
    [{ tryOut: { state: "running", at: AT } }, "untried"],
    [{ tryOut: { state: "not-seen", at: AT } }, "notSeen"],
    [{ tryOut: { state: "could-not", at: AT } }, "notSeen"],
    [{ card: 7 }, "about"],
    [{ exploration: "X-1" }, "about"],
    [{ moved: true }, "edited"],
    [{ takenBack: true }, "takenBack"],
    [{ ticket: undefined }, "notOnBoard"],
  ] as const)
    assert.equal(waitsFor(clear(over), []), why, JSON.stringify(over));
  // A person planned it; Sieve's own suggestion holds nothing back.
  assert.equal(waitsFor(clear({ moved: true }), ["G-1"]), "next");
  assert.equal(waitsFor(clear({ nextWhy: "Breaks trust." }), ["G-1"]), null);
  // Not a clear bug: only a person sends it.
  assert.equal(waitsFor(clear({ way: "easy" }), []), undefined);
  assert.equal(waitsFor(clear({ type: "wish" }), []), undefined);
  assert.equal(waitsFor(clear({ agreed: undefined }), []), undefined);
});

function board(stage: string) {
  const did: string[] = [];
  const cards = {
    show: () => Promise.resolve({ stage }),
    move: (number: number, to: string) => {
      did.push(`move ${String(number)} ${to}`);
      return Promise.resolve();
    },
    addLabels: (number: number, labels: string[]) => {
      did.push(`add ${String(number)} ${labels.join()}`);
      return Promise.resolve();
    },
    removeLabels: (number: number, labels: string[]) => {
      did.push(`remove ${String(number)} ${labels.join()}`);
      return Promise.resolve();
    },
  } as unknown as Cards;
  return { did, cards: () => cards };
}

function sent() {
  const { store } = acme();
  store.saveSorting({
    at: AT,
    sorted: [],
    groups: [clear()],
    done: [],
  });
  const handOff = (id: string) => {
    const sorting = store.sorting();
    const group = sorting.groups.find((one) => one.id === id);
    store.saveSorting({
      ...sorting,
      groups: [],
      done: [{ did: "card", id: "#41", title: group?.title ?? "" }],
    });
    return Promise.resolve({ id: "#41" });
  };
  return { store, handOff };
}

test("it goes with the label, and taken back it stays", async () => {
  const { store, handOff } = sent();
  const { did, cards } = board("todo");
  assert.equal(await goByItself("G-1", { store, cards, handOff }), true);
  assert.deepEqual(did, ["add 41 auto-fix"]);
  const [done] = store.sorting().done;
  assert.equal(done?.auto, "shop/BLUEPRINT.md");

  await takeBack(done.at ?? "", { store, cards });
  assert.deepEqual(did.slice(1), ["move 41 backlog", "remove 41 auto-fix"]);
  const [back] = store.sorting().groups;
  assert.equal(back?.takenBack, true);
  assert.equal(store.sorting().done.length, 0);
  assert.equal(await goByItself("G-1", { store, cards, handOff }), false);
});

test("one being worked on is not taken back", async () => {
  const { store, handOff } = sent();
  const { cards } = board("doing");
  await goByItself("G-1", { store, cards, handOff });
  const [done] = store.sorting().done;
  await assert.rejects(
    takeBack(done?.at ?? "", { store, cards }),
    /being worked on/,
  );
});
