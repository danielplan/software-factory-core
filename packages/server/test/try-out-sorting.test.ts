import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import type { KobbleStore, TryOut } from "@software-factory/core";

import type { Cards } from "../src/cards/cards.ts";
import { tryOutShots } from "@software-factory/core";
import { sieving, writes } from "./pretend-sieve.ts";
import { acme, SAID } from "./sort-fixture.ts";
import { sorterOn } from "./sorter-fixture.ts";

// What Sieve's run and the hand-off do with a try-out: a bug the run made is
// tried out, a result stays when a run saves, the card uses it.

const SEEN: TryOut = {
  state: "seen",
  at: "2026-12-16T10:00:00.000Z",
  steps: ["Add gloves", "Reload the page"],
  happened: "The basket is empty again.",
  expected: "The gloves are still there.",
  tried: [],
  needs: "",
  why: "",
  pictures: ["after.png"],
  others: [],
};

function sorterOf(store: KobbleStore, factory: string) {
  const tried: string[][] = [];
  const { claude } = sieving([writes(SAID)]);
  const sorter = sorterOn(store, factory, claude, {
    cards: () => [],
    tryOut: (ids) => tried.push(ids),
  });
  return { sorter, tried };
}

test("a run tells which things it made, so its bugs are tried out; a wish is among them too, for the try-out to refuse", async () => {
  const { store, factory } = acme();
  const { sorter, tried } = sorterOf(store, factory);
  await sorter.sort();
  assert.deepEqual(tried, [["G-1", "G-2"]]);
  assert.deepEqual(
    sorter.view().groups.map((one) => [one.id, one.type, one.tryOut]),
    [
      ["G-1", "bug", null],
      ["G-2", "wish", null],
    ],
  );
});

test("Hand off on a seen bug: the card has the steps, what happened and the picture, and no cause", async () => {
  const { store, factory } = acme();
  const { sorter } = sorterOf(store, factory);
  await sorter.sort();
  const sorting = store.sorting();
  store.saveSorting({
    ...sorting,
    groups: sorting.groups.map((one) =>
      one.id === "G-1" ? { ...one, tryOut: SEEN } : one,
    ),
  });
  writeFileSync(join(tryOutShots(store.root, "G-1"), "after.png"), "picture");
  const made: { title: string; body: string }[] = [];
  const cards = (): Cards =>
    ({
      create: (title: string, body: string) => {
        made.push({ title, body });
        return Promise.resolve({ number: 77 });
      },
    }) as unknown as Cards;
  await sorter.handOff("G-1", cards);
  const [card] = made;
  assert.ok(card);
  assert.match(card.body, /What Sieve saw when it tried it out/);
  assert.match(card.body, /1\. Add gloves\n2\. Reload the page/);
  assert.match(card.body, /What happened: The basket is empty again\./);
  assert.doesNotMatch(card.body, /Likely cause/);
  const link = /!\[after\.png\]\(([^)]+)\)/.exec(card.body);
  assert.ok(link);
  // The picture is kept where the team's git keeps it, for the card's page.
  const path = link[1] ?? "";
  assert.match(path, /kobble\/tryouts\/G-1-\d{4}-\d{2}-\d{2}\/after\.png$/);
  assert.equal(readFileSync(join(factory, path), "utf8"), "picture");
});
