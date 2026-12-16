import assert from "node:assert/strict";
import { test } from "node:test";

import type { SignalRow } from "../src/api/client.ts";
import type { SortGroup } from "../src/api/schemas/signals.ts";
import {
  onlyFrom,
  placeOf,
  sourcesOf,
  topicsOf,
  voiceOf,
  whenOf,
} from "../src/extensions/signals/thing-groups.ts";
import { ENGLISH } from "../src/i18n/messages.ts";

// The sorted signals as folding topic groups, what kind of words a quote is,
// where and when it was said, and the stack of new signals.

const thing = (id: string, fields: object = {}): SortGroup =>
  ({
    id,
    topic: null,
    type: "feedback",
    signals: [],
    ...fields,
  }) as unknown as SortGroup;

const signal = (id: string, fields: object = {}): SignalRow =>
  ({
    id,
    source: "test",
    personaName: null,
    personaFace: null,
    at: "2026-12-03T10:00:00.000Z",
    ...fields,
  }) as unknown as SignalRow;

test("topics are in the order of their first signal, the signals in each in their order, Not sorted yet last", () => {
  const topics = topicsOf([
    thing("G-1", { topic: "Board" }),
    thing("G-2"),
    thing("G-3", { topic: "Getting started" }),
    thing("G-4", { topic: "Board" }),
  ]);
  assert.deepEqual(
    topics.map((one) => [one.name, one.groups.map((group) => group.id)]),
    [
      ["Board", ["G-1", "G-4"]],
      ["Getting started", ["G-3"]],
      [null, ["G-2"]],
    ],
  );
});

test("signals from before topics are all in Not sorted yet, and no topic is shown with none", () => {
  assert.deepEqual(
    topicsOf([thing("G-1"), thing("G-2")]).map((one) => one.name),
    [null],
  );
  assert.deepEqual(topicsOf([]), []);
});

test("a quote's words are User words, a Team note, a Test finding or an App event, by where it came from", () => {
  const voices = [
    "interview",
    "feedback",
    "note",
    "backlog",
    "test",
    "app",
    "usage",
    "errors",
  ].map((source) => voiceOf({ source } as SignalRow));
  assert.deepEqual(voices, [
    "userWords",
    "userWords",
    "teamNote",
    "teamNote",
    "testFinding",
    "appEvent",
    "appEvent",
    "appEvent",
  ]);
});

test("where a quote came from: a persona's test and its step, the backlog issue, or the source", () => {
  const t = ENGLISH;
  assert.equal(
    placeOf(signal("a", { personaName: "Maya", step: { number: 3 } }), t),
    "Maya's test, step 3",
  );
  assert.equal(placeOf(signal("a"), t), "Mission");
  assert.equal(placeOf(signal("a", { source: "errors" }), t), "Errors");
  assert.equal(
    placeOf(signal("a", { source: "backlog", issue: { number: 41 } }), t),
    "Backlog · #41",
  );
  assert.equal(whenOf(signal("a"), "en"), "Dec 3");
});

test("only the signals with a quote from the picked source; all when none is picked", () => {
  const byId = new Map([
    ["S-1", signal("S-1", { source: "app" })],
    ["S-2", signal("S-2", { source: "test" })],
  ]);
  const groups = [
    thing("G-1", { signals: ["S-1"] }),
    thing("G-2", { signals: ["S-2", "S-1"] }),
    thing("G-3", { signals: ["S-2"] }),
  ];
  assert.deepEqual(
    onlyFrom(groups, byId, "app").map((one) => one.id),
    ["G-1", "G-2"],
  );
  assert.equal(onlyFrom(groups, byId, null).length, 3);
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
