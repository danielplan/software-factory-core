import assert from "node:assert/strict";
import { test } from "node:test";

import type { KobbleStore } from "@software-factory/core";
import { tmpdir } from "node:os";

import type { FixPlan } from "../src/extensions/signals/fix-plan.ts";
import { Sorter } from "../src/extensions/signals/sorter.ts";
import { boardOf, card, cardsOf, store, syncOf } from "./backlog-board.ts";
import { plugsOf } from "./plugs.ts";
import { standIn } from "./pretend-claude.ts";

// Sieve's buttons on a thing with issues in it.

const PLAN: FixPlan = {
  title: "Bolt's title",
  happens: "It happens.",
  cause: "Because.",
  change: ["Change it"],
  check: "We will know.",
};

// Sieve's one thing: all of these signals.
function sorterOf(records: KobbleStore, answer: object) {
  const { claude } = standIn([JSON.stringify(answer)]);
  return new Sorter({
    claude,
    project: tmpdir(),
    store: () => records,
    explorations: () => [],
    cards: () => [{ number: 41, title: "Basket" }],
    test: () => null,
    plan: () => Promise.resolve(PLAN),
    changed: () => {},
  });
}

async function sorted(
  kind: "handoff" | "explore",
  numbers: number[],
  more: { card?: number; extra?: boolean } = {},
) {
  const records = store();
  const { work } = boardOf(numbers.map((n) => card(n)));
  const { cards, calls } = cardsOf();
  await syncOf(records, work, cards).sync.run();
  const ids = records.all("signals").map((one) => one.id);
  if (more.extra)
    ids.push(
      ...plugsOf(records)
        .signals.report([
          {
            type: "bug",
            source: "app",
            sourceId: null,
            customer: null,
            persona: null,
            at: "2026-12-02T10:00:00Z",
            text: "Gloves vanish",
            status: "new",
            to: null,
          },
        ])
        .map((one) => one.id),
    );
  const sorter = sorterOf(records, {
    things: [
      {
        title: "Gloves",
        why: "Clear.",
        signals: ids,
        type: kind === "handoff" ? "bug" : "wish",
        card: more.card ?? null,
        exploration: null,
      },
    ],
  });
  await sorter.sort();
  return { records, sorter, cards, calls };
}

test("Hand off moves the issue itself to To do with Bolt's plan: no new card", async () => {
  const { sorter, records, cards, calls } = await sorted("handoff", [7]);
  const made: string[] = [];
  const done = await sorter.handOff("G-1", () => ({
    ...cards,
    create: (title: string) => {
      made.push(title);
      return Promise.reject(new Error("No new card."));
    },
  }));
  assert.deepEqual(done, { did: "card", id: "#7", title: "Gloves" });
  assert.deepEqual(made, []);
  const [plan] = calls.plans;
  assert.ok(plan);
  assert.equal(plan[0], 7);
  assert.match(plan[1], /### Likely cause/);
  assert.deepEqual(calls.moved, [[7, "todo"]]);
  assert.deepEqual(calls.closed, []);
  const [signal] = records.all("signals");
  assert.deepEqual([signal?.status, signal?.to], ["fixed", "#7"]);
});

test("with several issues in one thing, the oldest is the card and the others are closed with 'Moved into #N'", async () => {
  const { sorter, records, cards, calls } = await sorted(
    "handoff",
    [12, 7, 9],
    { extra: true },
  );
  const done = await sorter.handOff("G-1", () => cards);
  assert.deepEqual(done, { did: "card", id: "#7", title: "Gloves" });
  assert.deepEqual(calls.moved, [[7, "todo"]]);
  assert.deepEqual(calls.closed, [
    [9, "not-needed"],
    [12, "not-needed"],
  ]);
  const said = calls.comments;
  assert.deepEqual(said.slice(1), [
    [9, "Moved into #7"],
    [12, "Moved into #7"],
  ]);
  // What the others said is not lost: it goes to the card as a comment.
  const [first] = said;
  assert.ok(first);
  assert.equal(first[0], 7);
  assert.match(first[1], /Gloves vanish/);
  assert.match(first[1], /Issue 9/);
  assert.ok(
    records
      .all("signals")
      .every((one) => one.status === "fixed" && one.to === "#7"),
  );
});

test("Add to #N comments on the card and closes the issues with 'Moved into #N'; Done says so", async () => {
  const { sorter, records, cards, calls } = await sorted("handoff", [7, 8], {
    card: 41,
  });
  const done = await sorter.handOff("G-1", () => cards);
  assert.deepEqual(done, { did: "moved", id: "#41", title: "Gloves" });
  assert.deepEqual(calls.moved, []);
  assert.equal(calls.comments[0]?.[0], 41);
  assert.deepEqual(calls.comments.slice(1), [
    [7, "Moved into #41"],
    [8, "Moved into #41"],
  ]);
  assert.deepEqual(calls.closed, [
    [7, "not-needed"],
    [8, "not-needed"],
  ]);
  assert.deepEqual(
    records.all("signals").map((one) => one.to),
    ["#41", "#41"],
  );
  assert.deepEqual(
    sorter.view().done.map((one) => one.did),
    ["moved"],
  );
});

test("Dismiss closes the issue with one line; a board that cannot close marks it dismissed in Kobble only", async () => {
  const { sorter, records, cards, calls } = await sorted("handoff", [7]);
  const done = await sorter.dismiss("G-1", () => cards);
  assert.equal(done.did, "dismissed");
  assert.deepEqual(calls.comments, [[7, "Dismissed by Sieve: Clear."]]);
  assert.deepEqual(calls.closed, [[7, "not-needed"]]);
  assert.equal(records.all("signals")[0]?.status, "dismissed");

  const other = await sorted("handoff", [7]);
  const plain = cardsOf({}, false);
  await other.sorter.dismiss("G-1", () => plain.cards);
  assert.deepEqual(plain.calls.comments, []);
  assert.deepEqual(plain.calls.closed, []);
  assert.equal(other.records.all("signals")[0]?.status, "dismissed");
});

test("Explore starts the exploration from the oldest issue, which stays in Backlog and is linked from it", async () => {
  const { sorter, records } = await sorted("explore", [9, 7]);
  const done = sorter.explore("G-1", plugsOf(records).ideas);
  assert.equal(done.did, "exploration");
  const exploration = records.get("explorations", done.id ?? "");
  assert.ok(exploration);
  assert.equal(exploration.issue, 7);
  assert.equal(exploration.heard.length, 2);
  assert.deepEqual(
    records.all("signals").map((one) => [one.status, one.to]),
    [
      ["explored", done.id],
      ["explored", done.id],
    ],
  );
});
