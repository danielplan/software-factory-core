import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { type KobbleSignal, KobbleStore } from "@software-factory/core";

import type { Cards } from "../src/cards/cards.ts";
import {
  dismissSignals,
  exploreSignals,
  fixSignals,
} from "../src/extensions/signals/actions.ts";
import { groupsOf, Sorter } from "../src/extensions/signals/sort.ts";
import { plugsOf } from "./plugs.ts";
import { standIn } from "./pretend-claude.ts";
import { stage } from "./stage.ts";

// Sieve, the sorter: it suggests groups of new signals and what to do with
// each; a person decides, group by group.

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");

function acme(): { store: KobbleStore; factory: string } {
  const factory = mkdtempSync(join(tmpdir(), "sort-"));
  cpSync(join(ACME, "factory", "kobble"), join(factory, "kobble"), {
    recursive: true,
  });
  return { store: new KobbleStore(factory), factory };
}

const SAID = JSON.stringify({
  groups: [
    {
      title: "The basket forgets what was in it",
      why: "Something is lost; one fix.",
      signals: ["S-0002", "S-0404"],
      suggest: "fix",
      exploration: "X-1",
    },
    {
      title: "Guests want to know when it comes",
      why: "A wish about the delivery.",
      signals: ["S-0003", "S-0002"],
      suggest: "explore",
      exploration: "X-9",
    },
    {
      title: "Nothing left",
      why: "Only signals placed already.",
      signals: ["S-0002"],
      suggest: "dismiss",
      exploration: null,
    },
  ],
});

function inputOf(store: KobbleStore) {
  return {
    signals: store
      .all("signals")
      .filter((one) => one.status === "new")
      .map((signal) => ({ signal, test: null })),
    explorations: [{ id: "X-1", title: "The basket" }],
    handled: [],
  };
}

test("Sieve's answer is checked: each signal once, only signals and explorations it was given", () => {
  const { store } = acme();
  const groups = groupsOf(`Here they are. ${SAID}`, inputOf(store));
  assert.deepEqual(groups, [
    {
      id: "G-1",
      title: "The basket forgets what was in it",
      why: "Something is lost; one fix.",
      signals: ["S-0002"],
      suggest: "fix",
      exploration: null,
    },
    {
      id: "G-2",
      title: "Guests want to know when it comes",
      why: "A wish about the delivery.",
      signals: ["S-0003"],
      suggest: "explore",
      exploration: null,
    },
  ]);
  assert.throws(
    () => groupsOf("no groups", inputOf(store)),
    /Sieve's suggestions could not be read/,
  );
});

test("one sort at a time, sorted again after; the suggestions stay beside the signals", async () => {
  const { store, factory } = acme();
  const { claude, seen } = standIn([SAID, SAID, null]);
  let changes = 0;
  const sorter = new Sorter({
    claude,
    project: factory,
    store: () => store,
    explorations: () => store.all("explorations"),
    test: () => null,
    changed: () => {
      changes += 1;
    },
    afterMs: 5,
  });
  assert.deepEqual(sorter.view(), {
    sorting: false,
    at: null,
    groups: [],
    unsorted: 2,
    problem: null,
  });
  const first = sorter.sort();
  assert.equal(sorter.view().sorting, true);
  void sorter.sort();
  await first;
  await new Promise((done) => setTimeout(done, 20));
  assert.equal(seen.length, 2);
  const [asked] = seen;
  assert.ok(asked);
  assert.equal(asked.readOnly, true);
  assert.deepEqual(asked.tools, ["Read", "Grep", "Glob"]);
  assert.match(asked.prompt, /S-0002 \(bug, from test/);
  assert.match(asked.prompt, /X-1: The basket is empty/);
  assert.match(asked.prompt, /fixed \(#41\): The order confirmation/);
  assert.match(asked.instructions ?? "", /You are Sieve, the sorter/);
  assert.ok(changes >= 4);
  const view = sorter.view();
  assert.equal(view.unsorted, 0);
  assert.deepEqual(
    view.groups.map((group) => [group.id, group.signals, group.exploration]),
    [
      ["G-1", ["S-0002"], null],
      ["G-2", ["S-0003"], null],
    ],
  );
  assert.ok(existsSync(join(factory, "kobble", "signals", ".sorting.json")));
  assert.match(
    readFileSync(join(factory, ".gitignore"), "utf8"),
    /kobble\/signals\//,
  );
  // Not now: the group leaves the suggestions, its signal stays new.
  sorter.setAside("G-2");
  assert.deepEqual(
    sorter.view().groups.map((group) => group.id),
    ["G-1"],
  );
  assert.throws(() => {
    sorter.setAside("G-9");
  }, /There is no suggestion “G-9”/);
  // A handled signal leaves its group; a group with none left goes.
  dismissSignals(store, ["S-0002"]);
  assert.deepEqual(sorter.view().groups, []);
  // A sort that fails keeps what was there and says why.
  await sorter.sort();
  assert.match(sorter.view().problem ?? "", /Sieve could not sort them: spawn/);
});

test("new signals are sorted a little after they come in, together", async () => {
  const { store, factory } = acme();
  const { claude, seen } = standIn([SAID]);
  const sorter = new Sorter({
    claude,
    project: factory,
    store: () => store,
    explorations: () => [],
    test: () => null,
    changed: () => {},
    afterMs: 10,
  });
  sorter.heard();
  sorter.heard();
  await new Promise((done) => setTimeout(done, 40));
  assert.equal(seen.length, 1);
  sorter.heard();
  sorter.close();
  await new Promise((done) => setTimeout(done, 30));
  assert.equal(seen.length, 1);
});

test("a group: fixed with one card, explored into one exploration, or dismissed", async () => {
  const { store } = acme();
  const made: { title: string; body: string }[] = [];
  const cards = {
    create: (title: string, body: string) => {
      made.push({ title, body });
      return Promise.resolve({ number: 91, url: "https://example.com/91" });
    },
  } as unknown as Cards;
  const fixed = await fixSignals(store, ["S-0002", "S-0003"], () => cards, {
    title: "Basket and delivery",
    text: "### What happens\nBoth.",
  });
  assert.deepEqual(
    fixed.map((one) => [one.id, one.status, one.to]),
    [
      ["S-0002", "fixed", "#91"],
      ["S-0003", "fixed", "#91"],
    ],
  );
  assert.equal(made.length, 1);
  assert.match(
    made[0]?.body ?? "",
    /signal=S-0002 -->[\s\S]*signal=S-0003 -->/,
  );
  await assert.rejects(
    fixSignals(store, ["S-0002"], () => cards),
    /handled already/,
  );

  const again = acme().store;
  const ideas = plugsOf(again).ideas;
  const reported: KobbleSignal[] = plugsOf(again).signals.report([
    {
      type: "feedback",
      source: "test",
      sourceId: null,
      customer: null,
      persona: null,
      at: "2026-12-01T10:00:00.000Z",
      text: "I wish the delivery said the hour.",
      status: "new",
      to: null,
    },
  ]);
  const ids = ["S-0003", ...reported.map((one) => one.id)];
  const { signals, exploration } = exploreSignals(again, ids, ideas, {
    title: "Guests want to know when it comes",
    why: "Two wishes about the delivery time.",
    exploration: null,
  });
  assert.equal(exploration.title, "Guests want to know when it comes");
  assert.equal(exploration.status, "waiting");
  assert.deepEqual(exploration.signals, ids);
  assert.ok(signals.every((one) => one.to === exploration.id));
  const added = exploreSignals(again, ["S-0002"], ideas, {
    title: "Basket",
    why: "The open one.",
    exploration: "X-1",
  });
  assert.equal(added.exploration.id, "X-1");
  assert.ok(added.exploration.signals.includes("S-0002"));
  assert.throws(
    () =>
      exploreSignals(again, ["S-0002"], null, {
        title: "t",
        why: "w",
        exploration: null,
      }),
    /handled already/,
  );
});

test("Sort again and a group's buttons, through the page's routes", async () => {
  const { claude } = standIn([SAID]);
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
  type View = { sorting: { sorting: boolean; groups: { id: string }[] } };
  const read = async () =>
    (await (await fetch(`${staged.base}/api/kobble/signals`)).json()) as View;
  try {
    await staged.post("/api/kobble/signals/sort", {});
    for (let i = 0; i < 50 && (await read()).sorting.sorting; i += 1)
      await new Promise((done) => setTimeout(done, 10));
    assert.deepEqual(
      (await read()).sorting.groups.map((group) => group.id),
      ["G-1", "G-2"],
    );
    const later = await staged.post("/api/kobble/signals/group/later", {
      group: "G-2",
    });
    assert.equal(later.status, 200);
    const dismissed = (await (
      await staged.post("/api/kobble/signals/group/dismiss", { group: "G-1" })
    ).json()) as { signals: { status: string }[] };
    assert.deepEqual(
      dismissed.signals.map((one) => one.status),
      ["dismissed"],
    );
    assert.deepEqual((await read()).sorting.groups, []);
    const missing = await staged.post("/api/kobble/signals/group/explore", {
      group: "G-1",
    });
    assert.deepEqual(await missing.json(), {
      error: "There is no suggestion “G-1”.",
    });
  } finally {
    staged.session.close();
    staged.server.close();
  }
});
