import assert from "node:assert/strict";
import { test } from "node:test";

import type { SignalRow } from "../src/api/client.ts";
import type { SortGroup } from "../src/api/schemas/signals.ts";
import {
  fromWords,
  handOffCount,
  peopleOf,
  sourcesOf,
  splitGroups,
} from "../src/extensions/signals/thing-groups.ts";
import { ENGLISH } from "../src/i18n/messages.ts";

// The sorted things as two folding groups (Ready to hand off, To explore),
// who said a thing, and the stack of new signals.

const thing = (id: string, fields: object = {}): SortGroup =>
  ({
    id,
    kind: "handoff",
    plan: { title: "t" },
    card: null,
    ...fields,
  }) as unknown as SortGroup;

const signal = (id: string, fields: object = {}): SignalRow =>
  ({
    id,
    source: "test",
    personaName: null,
    personaFace: null,
    ...fields,
  }) as unknown as SignalRow;

test("things to hand off and things to explore are two groups, the order kept", () => {
  const groups = [
    thing("G-1", { kind: "explore", plan: null }),
    thing("G-2"),
    thing("G-3", { plan: null }),
    thing("G-4", { kind: "explore", plan: null }),
  ];
  const { handOff, explore } = splitGroups(groups);
  assert.deepEqual(
    handOff.map((one) => one.id),
    ["G-2", "G-3"],
  );
  assert.deepEqual(
    explore.map((one) => one.id),
    ["G-1", "G-4"],
  );
});

test("a group with nothing in it is empty, so the page does not show it", () => {
  const { handOff, explore } = splitGroups([thing("G-1")]);
  assert.equal(handOff.length, 1);
  assert.equal(explore.length, 0);
});

test("Hand off N counts only what is ready: a plan, and Bolt not planning it", () => {
  const groups = [
    thing("G-1"),
    thing("G-2"),
    thing("G-3", { plan: null }),
    thing("G-4", { plan: null, card: 12 }),
    thing("G-5", { kind: "explore", plan: null }),
  ];
  assert.equal(handOffCount(groups, []), 2);
  assert.equal(handOffCount(groups, ["G-2"]), 1);
});

test("people are told apart by name; a signal with no name is one person", () => {
  const people = peopleOf([
    signal("a", { personaName: "Maya" }),
    signal("b", { personaName: "Maya" }),
    signal("c", { personaName: "Noor" }),
    signal("d"),
    signal("e"),
  ]);
  assert.deepEqual(
    people.map((one) => one.name),
    ["Maya", "Noor", null, null],
  );
});

test("a thing's second line: where it came from, and how many said it when more than one", () => {
  const t = ENGLISH;
  const one = [signal("a", { personaName: "Maya", source: "test" })];
  assert.equal(fromWords(one, t), "Maya's test");
  const three = [
    signal("a", { personaName: "Maya" }),
    signal("b", { personaName: "Noor" }),
    signal("c", { personaName: "Ana" }),
  ];
  assert.equal(fromWords(three, t), "Maya's test · 3 people said it");
  assert.equal(fromWords([signal("a", { source: "app" })], t), "In the app");
  assert.equal(fromWords([], t), "");
});

test("the stack shows each source once, the most said first", () => {
  const sources = sourcesOf([
    signal("a", { source: "app" }),
    signal("b", { source: "test" }),
    signal("c", { source: "test" }),
    signal("d", { source: "errors" }),
  ]);
  assert.deepEqual(sources, ["test", "app", "errors"]);
});
