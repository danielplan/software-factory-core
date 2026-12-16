import assert from "node:assert/strict";
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore } from "@software-factory/core";

import type { Cards } from "../src/cards/cards.ts";
import type { FixPlan } from "../src/extensions/signals/fix-plan.ts";
import { groupsOf } from "../src/extensions/signals/sort.ts";
import { Sorter } from "../src/extensions/signals/sorter.ts";
import { withWords } from "../src/extensions/signals/sorter-helpers.ts";
import { plugsOf } from "./plugs.ts";
import { ACME, acme, inputOf, PLAN, SAID, wordsSaid } from "./sort-fixture.ts";
import { standIn } from "./pretend-claude.ts";
import { stage } from "./stage.ts";

// Sieve goes through the new signals when the team asks: things to hand
// off (with Bolt's plan made first, or to an open card) or to explore first.
// A person decides, thing by thing.

test("Sieve's answer is checked: each signal once, only the signals, cards and explorations it was given", () => {
  const { store } = acme();
  const groups = groupsOf(`Here. ${SAID}`, inputOf(store));
  assert.deepEqual(
    groups.map((one) => [
      one.id,
      one.kind,
      one.signals,
      one.card,
      one.exploration,
    ]),
    [
      ["G-1", "handoff", ["S-0002"], null, "X-1"],
      ["G-2", "explore", ["S-0003"], null, null],
    ],
  );
  assert.deepEqual(
    groups.map((one) => [one.type, one.topic, one.about, one.detail]),
    [
      ["bug", "Basket", "", ""],
      ["wish", "Delivery", "", ""],
    ],
  );
  const toCard = groupsOf(
    JSON.stringify({
      things: [
        {
          title: "Basket",
          why: "The same as #41.",
          signals: ["S-0002"],
          type: "bug",
          card: 41,
          exploration: null,
        },
      ],
    }),
    inputOf(store),
  );
  assert.equal(toCard[0]?.card, 41);
  assert.throws(
    () => groupsOf("no", inputOf(store)),
    /Sieve's answer could not be read/,
  );
});

test("a file from before topics reads with every thing in Not sorted yet; new words move a thing to the way its type decides", () => {
  const { store, factory } = acme();
  const [group] = groupsOf(SAID, inputOf(store));
  assert.ok(group);
  const { topic, about, detail, ...older } = group;
  void [topic, about, detail];
  writeFileSync(
    join(factory, "kobble", "signals", ".sorting.json"),
    JSON.stringify({ at: null, sorted: [], groups: [older], done: [] }),
  );
  const [read] = store.sorting().groups;
  assert.deepEqual([read?.topic, read?.about, read?.detail], [null, "", ""]);
  assert.equal(read?.title, group.title);
  // Written again as a wish: no longer handed off, so no plan and no card.
  const planned = { ...group, plan: PLAN, card: 41 };
  const wish = withWords(planned, {
    title: "A wish",
    about: "a",
    detail: "b",
    type: "wish",
  });
  assert.deepEqual([wish.kind, wish.plan, wish.card], ["explore", null, null]);
  const same = withWords(planned, {
    title: "Still a bug",
    about: "a",
    detail: "b",
    type: "bug",
  });
  assert.deepEqual([same.kind, same.plan, same.card], ["handoff", PLAN, 41]);
});

// What was done, without the moment it was done.
function withoutTime(done: object): object {
  return Object.fromEntries(
    Object.entries(done).filter(([key]) => key !== "at"),
  );
}

function sorterOf(
  store: KobbleStore,
  factory: string,
  answers: (string | null)[],
  plan: () => Promise<FixPlan> = () => Promise.resolve(PLAN),
) {
  const { claude, seen } = standIn(answers);
  let changes = 0;
  const planned: string[][] = [];
  const sorter = new Sorter({
    claude,
    project: factory,
    store: () => store,
    explorations: () => store.all("explorations"),
    cards: () => [{ number: 41, title: "Basket" }],
    test: () => null,
    plan: (heard) => {
      planned.push(heard.map(({ signal }) => signal.id));
      return plan();
    },
    changed: () => {
      changes += 1;
    },
  });
  return { sorter, seen, planned, changes: () => changes };
}

test("Go through them: one run, Bolt plans each hand-off before it is shown, kept beside the signals", async () => {
  const { store, factory } = acme();
  const { sorter, seen, planned, changes } = sorterOf(store, factory, [
    SAID,
    null,
  ]);
  assert.equal(sorter.view().unsorted.length, 2);
  const run = sorter.sort();
  assert.equal(sorter.view().sorting, true);
  assert.equal(sorter.sort(), run);
  await run;
  // Filing, then the words of each of the two things (they fail here, and
  // keep what they had).
  assert.equal(seen.length, 3);
  const [asked] = seen;
  assert.ok(asked);
  assert.equal(asked.readOnly, true);
  assert.match(asked.prompt, /The open cards on the board:\n#41: Basket/);
  assert.match(asked.prompt, /X-1: The basket is empty/);
  assert.match(asked.prompt, /fixed \(#41\): The order confirmation/);
  assert.match(asked.instructions ?? "", /You are Sieve, the sorter/);
  assert.deepEqual(planned, [["S-0002"]]);
  const view = sorter.view();
  assert.equal(view.sorting, false);
  assert.deepEqual(view.unsorted, []);
  assert.deepEqual(view.groups[0]?.plan, PLAN);
  assert.equal(view.groups[1]?.plan, null);
  assert.ok(changes() >= 2);
  assert.ok(existsSync(join(factory, "kobble", "signals", ".sorting.json")));
  assert.match(
    readFileSync(join(factory, ".gitignore"), "utf8"),
    /kobble\/signals\//,
  );
  // A run that fails keeps what there was and says why.
  const [old] = store.all("signals").filter((one) => one.id === "S-0003");
  assert.ok(old);
  store.put("signals", { ...old, id: "S-0500" });
  await sorter.sort();
  assert.match(
    sorter.view().problem ?? "",
    /Sieve could not go through them: spawn/,
  );
  assert.equal(sorter.view().groups.length, 2);
});

test("a plan Bolt could not make leaves the hand-off without one; a file in an earlier shape reads as never gone through", async () => {
  const { store, factory } = acme();
  writeFileSync(
    join(factory, "kobble", "signals", ".sorting.json"),
    JSON.stringify({ at: null, sorted: [], groups: [] }),
  );
  assert.equal(store.sorting().groups.length, 0);
  const { sorter } = sorterOf(store, factory, [SAID], () =>
    Promise.reject(new Error("no")),
  );
  await sorter.sort();
  assert.equal(sorter.view().groups[0]?.plan, null);
});

test("Hand off makes one card with Bolt's plan, Add to #N comments on the open card; Explore and Dismiss; Done says what became of each", async () => {
  const { store, factory } = acme();
  const toCard = JSON.stringify({
    things: [
      {
        title: "The basket forgets",
        why: "Clear.",
        signals: ["S-0002"],
        type: "bug",
        card: null,
        exploration: null,
      },
      {
        title: "Delivery hour",
        why: "The same as #41.",
        signals: ["S-0003"],
        type: "bug",
        card: 41,
        exploration: null,
      },
    ],
  });
  const { sorter, planned } = sorterOf(store, factory, [toCard]);
  await sorter.sort();
  assert.deepEqual(planned, [["S-0002"]]);
  const made: { title: string; body: string }[] = [];
  const comments: { number: number; text: string }[] = [];
  const cards = {
    create: (title: string, body: string) => {
      made.push({ title, body });
      return Promise.resolve({ number: 90, url: "https://example.com/90" });
    },
    comment: (number: number, text: string) => {
      comments.push({ number, text });
      return Promise.resolve();
    },
  } as unknown as Cards;
  assert.deepEqual(withoutTime(await sorter.handOff("G-1", () => cards)), {
    did: "card",
    id: "#90",
    title: "The basket forgets",
  });
  const card = made[0];
  assert.ok(card);
  assert.equal(card.title, "The basket keeps its gloves");
  assert.match(card.body, /### Likely cause/);
  assert.deepEqual(withoutTime(await sorter.handOff("G-2", () => cards)), {
    did: "added",
    id: "#41",
    title: "Delivery hour",
  });
  const comment = comments[0];
  assert.ok(comment);
  assert.equal(comment.number, 41);
  assert.match(comment.text, /signal=S-0003 -->/);
  assert.equal(store.get("signals", "S-0003")?.to, "#41");
  assert.deepEqual(
    sorter.view().done.map((one) => one.did),
    ["card", "added"],
  );
  assert.equal(sorter.view().groups.length, 0);

  const other = acme();
  const second = sorterOf(other.store, other.factory, [SAID]);
  await second.sorter.sort();
  const ideas = plugsOf(other.store).ideas;
  const explored = second.sorter.explore("G-2", ideas);
  assert.equal(explored.did, "exploration");
  assert.equal(other.store.get("signals", "S-0003")?.to, explored.id);
  assert.deepEqual(withoutTime(await second.sorter.dismiss("G-1")), {
    did: "dismissed",
    id: null,
    title: "The basket forgets what was in it",
  });
  assert.equal(other.store.get("signals", "S-0002")?.status, "dismissed");
});

test("Go through them and a thing's buttons, through the page's routes", async () => {
  const { claude } = standIn([
    SAID,
    wordsSaid("The basket forgets", "bug"),
    wordsSaid("Guests plan around the delivery", "wish"),
    JSON.stringify(PLAN),
  ]);
  const none = () => Promise.reject(new Error("No app here."));
  const staged = await stage(
    claude,
    {},
    undefined,
    [],
    { apps: () => [], app: none, browser: none },
    true,
  );
  const root = staged.session.createCompany({ name: "Acme", about: "" });
  cpSync(join(ACME, "factory", "kobble"), join(root, "kobble"), {
    recursive: true,
  });
  type View = {
    sorting: { sorting: boolean; groups: { id: string; plan: unknown }[] };
  };
  const read = async () =>
    (await (await fetch(`${staged.base}/api/kobble/signals`)).json()) as View;
  try {
    await staged.post("/api/kobble/signals/sort", {});
    for (let i = 0; i < 50 && (await read()).sorting.sorting; i += 1)
      await new Promise((done) => setTimeout(done, 10));
    const { groups } = (await read()).sorting;
    assert.deepEqual(
      groups.map((one) => one.id),
      ["G-1", "G-2"],
    );
    assert.deepEqual(groups[0]?.plan, PLAN);
    const dismissed = (await (
      await staged.post("/api/kobble/signals/group/dismiss", { group: "G-1" })
    ).json()) as { done: { did: string } };
    assert.equal(dismissed.done.did, "dismissed");
    const missing = await staged.post("/api/kobble/signals/group/explore", {
      group: "G-1",
    });
    assert.deepEqual(await missing.json(), {
      error: "There is no thing “G-1”.",
    });
  } finally {
    staged.session.close();
    staged.server.close();
  }
});

test("new signals after that: Sieve reads only those, adds them to a thing there or makes a new one among them; Done and moves stay", async () => {
  const { store, factory } = acme();
  const second = JSON.stringify({
    things: [
      {
        title: "The basket forgets",
        why: "Clear.",
        signals: ["S-0500"],
        type: "bug",
        card: null,
        exploration: null,
        joins: "G-1",
      },
      {
        title: "The order total is wrong",
        why: "Clear what to do.",
        signals: ["S-0501"],
        type: "bug",
        card: null,
        exploration: null,
        before: "G-2",
      },
    ],
  });
  const { sorter, seen, planned } = sorterOf(store, factory, [
    SAID,
    wordsSaid("The basket forgets", "bug"),
    wordsSaid("Delivery hour", "wish"),
    second,
    wordsSaid("The basket forgets, again", "bug"),
    wordsSaid("The order total is wrong", "bug"),
  ]);
  await sorter.sort();
  assert.deepEqual(
    sorter.view().groups.map((one) => [one.title, one.about, one.type]),
    [
      ["The basket forgets", "Short: The basket forgets", "bug"],
      ["Delivery hour", "Short: Delivery hour", "wish"],
    ],
  );
  const [old] = store.all("signals").filter((one) => one.id === "S-0003");
  assert.ok(old);
  for (const id of ["S-0500", "S-0501"])
    store.put("signals", { ...old, id, status: "new" });
  assert.deepEqual(sorter.view().unsorted, ["S-0500", "S-0501"]);
  assert.equal(sorter.view().groups.length, 2);
  await sorter.sort();
  const asked = seen[3];
  assert.ok(asked);
  assert.doesNotMatch(asked.prompt, /S-0002 \(/);
  assert.match(asked.prompt, /S-0500 \(/);
  assert.match(
    asked.prompt,
    /The things already on the page, the first first:\nG-1 \(bug, in Basket\): The basket forgets\nG-2 \(wish, in Delivery\)/,
  );
  const view = sorter.view();
  assert.deepEqual(view.unsorted, []);
  assert.deepEqual(
    view.groups.map((one) => [one.id, one.kind, one.signals, one.fresh]),
    [
      ["G-1", "handoff", ["S-0002", "S-0500"], ["S-0500"]],
      ["G-3", "handoff", ["S-0501"], ["S-0501"]],
      ["G-2", "explore", ["S-0003"], []],
    ],
  );
  // Only the touched things are written again, each from all its evidence:
  // G-1 (a new quote) and the new G-3, not G-2.
  assert.equal(seen.length, 6);
  assert.match(seen[4]?.prompt ?? "", /S-0002 \(.*S-0500 \(/s);
  assert.doesNotMatch(seen[4]?.prompt ?? "", /S-0003 \(/);
  assert.deepEqual(
    view.groups.map((one) => [one.id, one.title, one.topic]),
    [
      ["G-1", "The basket forgets, again", "Basket"],
      ["G-3", "The order total is wrong", null],
      ["G-2", "Delivery hour", "Delivery"],
    ],
  );
  // G-1 got a new signal: Bolt planned it again, with it.
  assert.deepEqual(planned.at(-1), ["S-0501"]);
  assert.ok(planned.some((one) => one.join() === "S-0002,S-0500"));
});
