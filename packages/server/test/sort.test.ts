import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore } from "@software-factory/core";

import type { Cards } from "../src/cards/cards.ts";
import type { FixPlan } from "../src/extensions/signals/fix-plan.ts";
import { groupsOf } from "../src/extensions/signals/sort.ts";
import { Sorter } from "../src/extensions/signals/sorter.ts";
import { plugsOf } from "./plugs.ts";
import { standIn } from "./pretend-claude.ts";
import { stage } from "./stage.ts";

// Sieve goes through the new signals when the team asks: things to hand
// off (with Bolt's plan made first, or to an open card), to explore first,
// or for later. A person decides, thing by thing.

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");

function acme(): { store: KobbleStore; factory: string } {
  const factory = mkdtempSync(join(tmpdir(), "sort-"));
  cpSync(join(ACME, "factory", "kobble"), join(factory, "kobble"), {
    recursive: true,
  });
  return { store: new KobbleStore(factory), factory };
}

const SAID = JSON.stringify({
  things: [
    {
      title: "The basket forgets what was in it",
      why: "Clear what to do.",
      signals: ["S-0002", "S-0404"],
      kind: "handoff",
      card: null,
      exploration: "X-1",
    },
    {
      title: "Guests cannot plan around the delivery",
      why: "Show the hour, or a window?",
      signals: ["S-0003", "S-0002"],
      kind: "explore",
      card: 9,
      exploration: "X-9",
    },
  ],
});

const PLAN: FixPlan = {
  title: "The basket keeps its gloves",
  happens: "The basket is empty when Mia comes back.",
  cause: "The basket lives only in the page.",
  change: ["Keep the basket with the customer"],
  check: "Mia comes back and the gloves are there.",
};

function inputOf(store: KobbleStore) {
  return {
    signals: store
      .all("signals")
      .filter((one) => one.status === "new")
      .map((signal) => ({ signal, test: null })),
    explorations: [{ id: "X-1", title: "The basket" }],
    cards: [{ number: 41, title: "Basket" }],
    handled: [],
    things: [],
  };
}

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
      ["G-1", "handoff", ["S-0002"], null, null],
      ["G-2", "explore", ["S-0003"], null, null],
    ],
  );
  const toCard = groupsOf(
    JSON.stringify({
      things: [
        {
          title: "Basket",
          why: "The same as #41.",
          signals: ["S-0002"],
          kind: "handoff",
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
  assert.equal(seen.length, 1);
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

test("the menu moves a thing: later goes last, to Hand off Bolt plans it then", async () => {
  const { store, factory } = acme();
  let answer: (plan: FixPlan) => void = () => {};
  let calls = 0;
  const { sorter } = sorterOf(store, factory, [SAID], () => {
    calls += 1;
    if (calls === 1) return Promise.resolve(PLAN);
    return new Promise<FixPlan>((resolve) => {
      answer = resolve;
    });
  });
  await sorter.sort();
  sorter.move("G-1", "later");
  assert.deepEqual(
    sorter.view().groups.map((one) => [one.id, one.kind, one.moved]),
    [
      ["G-2", "explore", false],
      ["G-1", "later", true],
    ],
  );
  sorter.move("G-2", "handoff");
  assert.deepEqual(sorter.view().planning, ["G-2"]);
  answer({ ...PLAN, title: "Delivery hour" });
  await new Promise((done) => setTimeout(done, 10));
  assert.deepEqual(sorter.view().planning, []);
  assert.equal(sorter.view().groups[0]?.plan?.title, "Delivery hour");
  assert.throws(() => {
    sorter.move("G-9", "later");
  }, /There is no thing “G-9”/);
});

test("Hand off makes one card with Bolt's plan, Add to #N comments on the open card; Explore and Dismiss; Done says what became of each", async () => {
  const { store, factory } = acme();
  const toCard = JSON.stringify({
    things: [
      {
        title: "The basket forgets",
        why: "Clear.",
        signals: ["S-0002"],
        kind: "handoff",
        card: null,
        exploration: null,
      },
      {
        title: "Delivery hour",
        why: "The same as #41.",
        signals: ["S-0003"],
        kind: "handoff",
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
  assert.deepEqual(await sorter.handOff("G-1", () => cards), {
    did: "card",
    id: "#90",
    title: "The basket forgets",
  });
  const card = made[0];
  assert.ok(card);
  assert.equal(card.title, "The basket keeps its gloves");
  assert.match(card.body, /### Likely cause/);
  assert.deepEqual(await sorter.handOff("G-2", () => cards), {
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
  assert.deepEqual(await second.sorter.dismiss("G-1"), {
    did: "dismissed",
    id: null,
    title: "The basket forgets what was in it",
  });
  assert.equal(other.store.get("signals", "S-0002")?.status, "dismissed");
});

test("Go through them and a thing's buttons, through the page's routes", async () => {
  const { claude } = standIn([SAID, JSON.stringify(PLAN)]);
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
    const moved = await staged.post("/api/kobble/signals/group/move", {
      group: "G-2",
      kind: "later",
    });
    assert.equal(moved.status, 200);
    const wrong = await staged.post("/api/kobble/signals/group/move", {
      group: "G-2",
      kind: "soon",
    });
    assert.deepEqual(await wrong.json(), {
      error: "“soon” is not a kind of thing.",
    });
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
        kind: "handoff",
        card: null,
        exploration: null,
        joins: "G-1",
      },
      {
        title: "The order total is wrong",
        why: "Clear what to do.",
        signals: ["S-0501"],
        kind: "handoff",
        card: null,
        exploration: null,
        before: "G-2",
      },
    ],
  });
  const { sorter, seen, planned } = sorterOf(store, factory, [SAID, second]);
  await sorter.sort();
  sorter.move("G-2", "later");
  const [old] = store.all("signals").filter((one) => one.id === "S-0003");
  assert.ok(old);
  for (const id of ["S-0500", "S-0501"])
    store.put("signals", { ...old, id, status: "new" });
  assert.deepEqual(sorter.view().unsorted, ["S-0500", "S-0501"]);
  assert.equal(sorter.view().groups.length, 2);
  await sorter.sort();
  const asked = seen[1];
  assert.ok(asked);
  assert.doesNotMatch(asked.prompt, /S-0002 \(/);
  assert.match(asked.prompt, /S-0500 \(/);
  assert.match(
    asked.prompt,
    /The things already on the page, the first first:\nG-1 \(handoff\): The basket forgets what was in it\nG-2 \(later\)/,
  );
  const view = sorter.view();
  assert.deepEqual(view.unsorted, []);
  assert.deepEqual(
    view.groups.map((one) => [one.id, one.kind, one.signals, one.fresh]),
    [
      ["G-1", "handoff", ["S-0002", "S-0500"], ["S-0500"]],
      ["G-3", "handoff", ["S-0501"], ["S-0501"]],
      ["G-2", "later", ["S-0003"], []],
    ],
  );
  // G-1 got a new signal: Bolt planned it again, with it.
  assert.deepEqual(planned.at(-1), ["S-0501"]);
  assert.ok(planned.some((one) => one.join() === "S-0002,S-0500"));
});
