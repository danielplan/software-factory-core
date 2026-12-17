import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import type { KobbleStore, TryOut } from "@software-factory/core";

import type { Cards } from "../src/cards/cards.ts";
import { keptOf } from "../src/extensions/signals/sorter-helpers.ts";
import { Sorter } from "../src/extensions/signals/sorter.ts";
import { seenText } from "../src/extensions/signals/try-out-card.ts";
import { tryOutShots } from "@software-factory/core";
import { acme, PLAN, SAID, wordsSaid } from "./sort-fixture.ts";
import { standIn } from "./pretend-claude.ts";

// What Sieve's run and the hand-off do with a try-out: a bug the run made is
// tried out, a result stays when a run saves, the plan and the card use it.

const SEEN: TryOut = {
  state: "seen",
  at: "2026-12-16T10:00:00.000Z",
  steps: ["Add gloves", "Reload the page"],
  happened: "The basket is empty again.",
  expected: "The gloves are still there.",
  cause: "Likely: the basket lives only in the page.",
  file: "src/basket.ts",
  tried: [],
  needs: "",
  why: "",
  pictures: ["after.png"],
  others: [],
};

function sorterOf(store: KobbleStore, factory: string, answers: string[]) {
  const { claude } = standIn(answers);
  const tried: string[][] = [];
  const planned: (TryOut | null | undefined)[] = [];
  const sorter = new Sorter({
    claude,
    project: factory,
    store: () => store,
    explorations: () => [],
    cards: () => [],
    test: () => null,
    plan: (_heard, tryOut) => {
      planned.push(tryOut);
      return Promise.resolve(PLAN);
    },
    tryOut: (ids) => tried.push(ids),
    changed: () => undefined,
  });
  return { sorter, tried, planned };
}

test("a run tells which things it made, so its bugs are tried out; a wish is among them too, for the try-out to refuse", async () => {
  const { store, factory } = acme();
  const { sorter, tried } = sorterOf(store, factory, [
    SAID,
    wordsSaid("The basket forgets", "bug"),
    wordsSaid("Delivery hour", "wish"),
  ]);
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

test("a try-out that ended while Sieve read stays with its thing", () => {
  const group = {
    id: "G-1",
    title: "T",
    why: "W",
    signals: ["S-0002"],
    kind: "handoff" as const,
    topic: null,
    about: "",
    detail: "",
    type: "bug" as const,
    area: null,
    proposals: [],
    again: null,
    card: null,
    exploration: null,
    plan: null,
    moved: false,
    fresh: [],
    tryOut: null,
  };
  const kept = keptOf(
    [group, { ...group, id: "G-2" }],
    [{ ...group, id: "G-2" }],
    [{ ...group, tryOut: SEEN }],
  );
  assert.equal(kept[0]?.tryOut?.state, "seen");
  assert.equal(kept[1]?.tryOut, null);
});

test("the plan starts from what was seen: its steps and cause, and the steps again as the check", () => {
  const said = seenText(SEEN);
  assert.match(said, /SAW it/);
  assert.match(said, /1\. Add gloves\n2\. Reload the page/);
  assert.match(said, /Likely cause \(in src\/basket\.ts\)/);
  assert.match(said, /same steps done again/);
  assert.equal(seenText({ ...SEEN, state: "not-seen" }), "");
  assert.equal(seenText(null), "");
});

test("Hand off on a seen bug: the card has the steps, what happened, the cause and the picture", async () => {
  const { store, factory } = acme();
  const { sorter } = sorterOf(store, factory, [
    SAID,
    wordsSaid("The basket forgets", "bug"),
    wordsSaid("Delivery hour", "wish"),
  ]);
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
      pictureLink: (path: string) => `https://example.test/raw/${path}`,
    }) as unknown as Cards;
  await sorter.handOff("G-1", cards);
  const [card] = made;
  assert.ok(card);
  assert.match(card.body, /What Sieve saw when it tried it out/);
  assert.match(card.body, /1\. Add gloves\n2\. Reload the page/);
  assert.match(card.body, /What happened: The basket is empty again\./);
  assert.match(card.body, /Likely cause \(in `src\/basket\.ts`\)/);
  const link = /!\[after\.png\]\((https:\/\/example\.test\/raw\/[^)]+)\)/.exec(
    card.body,
  );
  assert.ok(link);
  // The picture is kept where the team's git keeps it, for the card's page.
  const path = (link[1] ?? "").replace("https://example.test/raw/", "");
  assert.match(path, /kobble\/tryouts\/G-1-\d{4}-\d{2}-\d{2}\/after\.png$/);
  assert.equal(readFileSync(join(factory, path), "utf8"), "picture");
});
