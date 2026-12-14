import assert from "node:assert/strict";
import { test } from "node:test";

import { groupsOf } from "../src/extensions/signals/sort.ts";
import { Sorter } from "../src/extensions/signals/sorter.ts";
import { standIn } from "./pretend-claude.ts";
import { acme, inputOf, PLAN } from "./sort-fixture.ts";

// Sieve says what kind of request each thing is and which part of the
// product it is about, proposes merges, splits and new names, and knows a
// thing the team dismissed before. A proposal changes nothing until Yes.

const said = (things: object[]) => JSON.stringify({ things });
const thing = (over: object) => ({
  title: "Export is hard to find",
  why: "Clear what to do.",
  signals: ["S-0002"],
  kind: "handoff",
  card: null,
  exploration: null,
  ...over,
});

test("a thing carries its kind and area, and only the proposals that make sense", () => {
  const { store } = acme();
  const [group] = groupsOf(
    said([
      thing({
        type: "request",
        area: "Export",
        proposals: [
          { act: "rename", title: "Export is buried", why: "Says it better." },
          { act: "merge", with: "G-9", why: "No such thing." },
          { act: "split", signals: ["S-9999"], why: "Not in it." },
        ],
      }),
    ]),
    inputOf(store),
  );
  // "request" is what the team calls a wish; a merge with a thing that is
  // not there and a split of signals it does not hold are left out.
  assert.deepEqual(
    [group?.type, group?.area, group?.proposals.map((one) => one.act)],
    ["wish", "Export", ["rename"]],
  );
  const [plain] = groupsOf(said([thing({})]), inputOf(store));
  assert.deepEqual(
    [plain?.type, plain?.area, plain?.proposals],
    ["feedback", null, []],
  );
});

test("a thing heard again says when the team dismissed it and how many people said it", () => {
  const { store } = acme();
  const input = {
    ...inputOf(store),
    dismissed: [{ title: "Wants dark mode", at: "2026-12-03T10:00:00.000Z" }],
  };
  const [group] = groupsOf(said([thing({ again: "D-1" })]), input);
  assert.deepEqual(group?.again, {
    dismissed: "2026-12-03T10:00:00.000Z",
    people: 1,
  });
  const [unknown] = groupsOf(said([thing({ again: "D-7" })]), input);
  assert.equal(unknown?.again, null);
});

test("Yes to a proposal changes the things; No only takes it away", async () => {
  const { store, factory } = acme();
  const answer = said([
    thing({
      signals: ["S-0002"],
      proposals: [
        { act: "rename", title: "Export is buried", why: "Clearer." },
      ],
    }),
    thing({ title: "Delivery hour", signals: ["S-0003"], kind: "explore" }),
  ]);
  const { claude } = standIn([answer]);
  const sorter = new Sorter({
    claude,
    project: factory,
    store: () => store,
    explorations: () => [],
    cards: () => [],
    test: () => null,
    plan: () => Promise.resolve(PLAN),
    changed: () => undefined,
  });
  await sorter.sort();
  assert.equal(sorter.view().problem, null);
  const first = sorter.view().groups[0];
  const rename = first?.proposals[0];
  assert.ok(rename);
  // Nothing changed yet.
  assert.equal(first.title, "Export is hard to find");

  sorter.answer("G-1", rename.id, true);
  assert.equal(sorter.view().groups[0]?.title, "Export is buried");
  assert.deepEqual(sorter.view().groups[0]?.proposals, []);
  assert.throws(() => {
    sorter.answer("G-1", rename.id, true);
  }, /There is no proposal/);
});
