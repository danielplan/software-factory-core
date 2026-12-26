import assert from "node:assert/strict";
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import type { Cards } from "../src/cards/cards.ts";
import { plugsOf } from "./plugs.ts";
import { sieving, writes, written } from "./pretend-sieve.ts";
import { ACME, acme, SAID } from "./sort-fixture.ts";
import { sorterOn } from "./sorter-fixture.ts";
import { stage } from "./stage.ts";
import { waitTime } from "./waiting.ts";

// Sieve goes through the new signals when the team asks: things to hand
// off (to a new card, or an open one) or to explore first. A person decides,
// thing by thing.

// What was done, without the moment it was done.
function withoutTime(done: object): object {
  return Object.fromEntries(
    Object.entries(done).filter(([key]) => key !== "at"),
  );
}

test("Go through them: one round, saved beside the signals, with no plan made; a round that fails keeps what there was", async () => {
  const { store, factory } = acme();
  const { claude, seen } = sieving([writes(SAID), null]);
  let changes = 0;
  const sorter = sorterOn(store, factory, claude, {
    changed: () => {
      changes += 1;
    },
  });
  assert.equal(sorter.view().unsorted.length, 2);
  const run = sorter.sort();
  assert.equal(sorter.view().sorting, true);
  assert.equal(sorter.sort(), run);
  await run;
  assert.equal(seen.length, 1);
  const [asked] = seen;
  assert.ok(asked);
  assert.equal(asked.readOnly, true);
  assert.match(asked.instructions ?? "", /You are Sieve/);
  const view = sorter.view();
  assert.equal(view.sorting, false);
  assert.deepEqual(view.unsorted, []);
  assert.deepEqual(
    view.last.map((one) => [one.signal, one.how, one.ticket]),
    [
      ["S-0002", "new", "G-1"],
      ["S-0003", "new", "G-2"],
    ],
  );
  assert.ok(changes >= 2);
  assert.ok(existsSync(join(factory, "kobble", "signals", ".sorting.json")));
  assert.match(
    readFileSync(join(factory, ".gitignore"), "utf8"),
    /kobble\/signals\//,
  );
  const [old] = store.all("signals").filter((one) => one.id === "S-0003");
  assert.ok(old);
  store.put("signals", { ...old, id: "S-0500", status: "new" });
  await sorter.sort();
  assert.match(
    sorter.view().problem ?? "",
    /Sieve could not go through them: spawn/,
  );
  assert.equal(sorter.view().groups.length, 2);
  assert.deepEqual(sorter.view().unsorted, ["S-0500"]);
});

test("a round counts what is done, and Stop keeps what is placed", async () => {
  const { store, factory } = acme();
  const seen: (string | null | number)[] = [];
  let sorter: ReturnType<typeof sorterOn> | null = null;
  const { claude, answers } = sieving([writes(SAID)]);
  sorter = sorterOn(store, factory, claude, {
    changed: () => {
      const view = sorter?.view();
      if (!view?.progress) return;
      seen.push(`${String(view.progress.done)}/${String(view.progress.of)}`);
      // Stop once the first ticket is written.
      if (view.progress.done === 1) sorter?.stop();
    },
  });
  await sorter.sort();
  assert.match(answers[0]?.[1] ?? "", /Stop was pressed/);
  assert.ok(seen.includes("1/2"));
  assert.equal(sorter.view().groups.length, 1);
  assert.deepEqual(sorter.view().unsorted, ["S-0003"]);
});

test("a file in an earlier shape reads as never gone through; a thing kept with a plan still reads, without it", async () => {
  const { store, factory } = acme();
  const file = join(factory, "kobble", "signals", ".sorting.json");
  writeFileSync(file, JSON.stringify({ at: null, sorted: [], groups: [] }));
  assert.equal(store.sorting().groups.length, 0);
  const sorter = sorterOn(store, factory, sieving([writes(SAID)]).claude);
  await sorter.sort();
  const kept = JSON.parse(readFileSync(file, "utf8")) as { groups: object[] };
  writeFileSync(
    file,
    JSON.stringify({
      ...kept,
      groups: kept.groups.map((one) => ({ ...one, plan: null })),
    }),
  );
  assert.equal(store.sorting().groups.length, 2);
  assert.ok(!("plan" in (store.sorting().groups[0] ?? {})));
});

test("Hand off makes one card labelled a bug, with no plan, Add to #N comments on the open card; Explore and Dismiss; Done says what became of each", async () => {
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
  const sorter = sorterOn(store, factory, sieving([writes(toCard)]).claude);
  await sorter.sort();
  const made: { title: string; body: string }[] = [];
  const comments: { number: number; text: string }[] = [];
  const types: [number, string][] = [];
  const cards = {
    setType: (number: number, type: string) => {
      types.push([number, type]);
      return Promise.resolve();
    },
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
  assert.equal(card.title, "The basket forgets");
  assert.doesNotMatch(card.body, /Likely cause/);
  assert.deepEqual(types, [[90, "bug"]]);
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
  const second = {
    sorter: sorterOn(
      other.store,
      other.factory,
      sieving([writes(SAID)]).claude,
    ),
  };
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
  const { claude } = sieving([writes(SAID)]);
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
    sorting: { sorting: boolean; groups: { id: string }[] };
  };
  const read = async () =>
    (await (await fetch(`${staged.base}/api/kobble/signals`)).json()) as View;
  try {
    await staged.post("/api/kobble/signals/sort", {});
    for (const inTime = waitTime(); inTime() && (await read()).sorting.sorting;)
      await new Promise((done) => setTimeout(done, 10));
    const { groups } = (await read()).sorting;
    assert.deepEqual(
      groups.map((one) => one.id),
      ["G-1", "G-2"],
    );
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

test("new signals after that: Sieve reads only those, adds them to a ticket there or makes a new one", async () => {
  const { store, factory } = acme();
  const { claude, answers } = sieving([
    writes(SAID),
    [
      ["list_signals", {}],
      written({ title: "", signals: ["S-0500"], joins: "G-1" }),
      written({
        title: "The order total is wrong",
        signals: ["S-0501"],
        type: "bug",
      }),
    ],
  ]);
  const sorter = sorterOn(store, factory, claude);
  await sorter.sort();
  const [old] = store.all("signals").filter((one) => one.id === "S-0003");
  assert.ok(old);
  for (const id of ["S-0500", "S-0501"])
    store.put("signals", { ...old, id, status: "new" });
  assert.deepEqual(sorter.view().unsorted, ["S-0500", "S-0501"]);
  await sorter.sort();
  const listed = answers[1]?.[0] ?? "";
  assert.doesNotMatch(listed, /S-0002 \(/);
  assert.match(listed, /S-0500 \(/);
  const view = sorter.view();
  assert.deepEqual(view.unsorted, []);
  assert.deepEqual(
    view.groups.map((one) => [one.id, one.signals, one.fresh]),
    [
      ["G-1", ["S-0002", "S-0500"], ["S-0500"]],
      ["G-2", ["S-0003"], []],
      ["G-3", ["S-0501"], []],
    ],
  );
});
