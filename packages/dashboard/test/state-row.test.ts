import assert from "node:assert/strict";
import { test } from "node:test";

import {
  type Moment,
  dataBroughtBy,
  dataNeededBy,
  dataOf,
  dataOffered,
  isLoading,
  markedKey,
  openedAt,
  stateEntries,
  shownKey,
} from "../src/extensions/explorations/board/state-row.ts";

const names = [
  { key: "everyday", name: "An ordinary day", about: "" },
  { key: "busy-week", name: "A busy week", about: "" },
  { key: "empty", name: "Empty", about: "" },
];

const situations = (kind: "world" | "own" = "own") => ({
  kind,
  names,
  current: "everyday",
  reads: true,
  switches: 0,
});

const moments = [
  { name: "First screen, light", opens: "/start?as=draft" },
  { name: "First screen, dark", opens: "/start?as=draft&state=dark" },
  { name: "Settings, Appearance", opens: "/settings?tab=look" },
];

const row = (kind: "world" | "own", states: string[], some = moments) =>
  stateEntries(situations(kind), { moments: some, states, usual: "usual" });

test("a project's own situations are not offered unless the maker named them for this feature", () => {
  for (const kind of ["own", "world"] as const) {
    assert.deepEqual(dataOffered(situations(kind), []), []);
    assert.deepEqual(
      row(kind, []).map(({ name }) => name),
      moments.map(({ name }) => name),
    );
  }
});

test("a dark-mode feature shows its moments, never an ordinary day or a busy week", () => {
  const shown = row("own", []).map(({ name }) => name);
  assert.deepEqual(shown, [
    "First screen, light",
    "First screen, dark",
    "Settings, Appearance",
  ]);
});

test("data sets the maker named come after the moments, with the page's own start", () => {
  const entries = row("own", ["empty"]);
  assert.deepEqual(
    entries.map(({ name }) => name),
    [...moments.map(({ name }) => name), "An ordinary day", "Empty"],
  );
  assert.equal(
    entries.some(({ name }) => name === "A busy week"),
    false,
  );
});

test("a feature with only data (a list) shows the sets named, and one set alone is no choice", () => {
  assert.deepEqual(
    row("world", ["empty", "busy-week"], []).map(({ key }) => key),
    ["data:everyday", "data:busy-week", "data:empty"],
  );
  assert.deepEqual(row("world", [], []), []);
});

test("states from before moments stay, beside the page's usual start", () => {
  const entries = row("world", ["loading", "empty"], []);
  assert.deepEqual(
    entries.map(({ kind, name }) => [kind, name]),
    [
      ["usual", "usual"],
      ["state", "loading"],
      ["data", "An ordinary day"],
      ["data", "Empty"],
    ],
  );
});

test("the first moment is how it opens; a pick wins; a stale pick is forgotten", () => {
  const entries = row("own", ["empty"]);
  assert.equal(shownKey(entries, "", "everyday"), "moment:0");
  assert.equal(shownKey(entries, "moment:2", "everyday"), "moment:2");
  assert.equal(shownKey(entries, "moment:9", "everyday"), "moment:0");
  const data = row("world", ["empty"], []);
  assert.equal(shownKey(data, "", "empty"), "data:empty");
  assert.equal(shownKey(data, "", null), "data:everyday");
});

test("a set of data opens on the first moment's page, where the feature is", () => {
  const list = [{ name: "Orders list", opens: "/orders" }];
  const world = situations("world");
  const entries = row("world", ["empty"], list);
  assert.deepEqual(openedAt(world, ["empty"], entries, "data:empty", "empty"), {
    state: "empty",
    address: "/orders",
  });
  // A moment keeps its own address; with no moment a set opens the page's start.
  assert.deepEqual(openedAt(world, ["empty"], entries, "moment:0", "empty"), {
    state: "",
    address: "/orders",
  });
  const data = row("world", ["empty"], []);
  assert.deepEqual(openedAt(world, ["empty"], data, "data:empty", "empty"), {
    state: "empty",
  });
});

// A moment carries the data it was made with: picking it after a data set
// brings that data back, so it opens the same way twice.
const rowWith = (data: string | undefined, states: string[]) =>
  stateEntries(situations("world"), {
    moments: [
      { name: "Orders page", opens: "/orders", ...(data ? { data } : {}) },
      { name: "Home", opens: "/" },
    ],
    states,
    usual: "usual",
  });

test("a moment picked while other data shows brings its own data back", () => {
  const states = ["busy-week", "empty"];
  const entries = rowWith("busy-week", states);
  const [orders, home] = entries;
  assert.ok(orders && home);
  const world = situations("world");
  assert.equal(dataBroughtBy(world, states, orders, "everyday"), "busy-week");
  // Already in it, or a moment made with no data in mind: nothing changes.
  assert.equal(dataBroughtBy(world, states, orders, "busy-week"), null);
  assert.equal(dataBroughtBy(world, states, home, "everyday"), null);
});

test("no data is brought when the feature offers no data sets, or the data is unknown", () => {
  for (const [data, states] of [
    ["busy-week", []],
    ["gone", ["empty"]],
  ] as const) {
    const entries = rowWith(data, [...states]);
    const [moment] = entries;
    assert.ok(moment);
    assert.equal(
      dataBroughtBy(situations("world"), [...states], moment, "everyday"),
      null,
    );
  }
});

test("a data set a moment opens with is not offered a second time", () => {
  const entries = rowWith("busy-week", ["busy-week", "empty"]);
  // "A busy week" is the "Orders page" moment already; "An ordinary day" (the
  // page's own start) and "Empty" have no moment, so they stay.
  assert.deepEqual(
    entries.map(({ key }) => key),
    ["moment:0", "moment:1", "data:everyday", "data:empty"],
  );
});

// A prototype with its own demo, from an older branch, knows fewer situations.

test("a data set the prototype's own copy does not know is not offered", () => {
  const old = (knows: string[]) =>
    stateEntries(situations("own"), {
      moments,
      states: ["busy-week", "empty"],
      usual: "usual",
      knows,
    })
      .filter(({ kind }) => kind === "data")
      .map(({ name }) => name);
  assert.deepEqual(old(["everyday", "busy-week", "empty"]), [
    "An ordinary day",
    "A busy week",
    "Empty",
  ]);
  assert.deepEqual(old(["everyday", "empty"]), ["An ordinary day", "Empty"]);
  // None known: no data set, so no data entry and no choice of data.
  assert.deepEqual(old([]), []);
  // A shared world is not the copy's: what the copy knows does not apply.
  assert.deepEqual(
    dataOffered(situations("world"), ["busy-week"], []).map(({ key }) => key),
    ["everyday", "busy-week"],
  );
  // A moment's data the copy does not know is not brought back either.
  const withData: Moment[] = [{ name: "First", opens: "/a", data: "empty" }];
  const [first] = row("own", ["busy-week"], withData);
  assert.ok(first);
  assert.equal(
    dataBroughtBy(
      situations("own"),
      ["busy-week", "empty"],
      first,
      "everyday",
      ["everyday"],
    ),
    null,
  );
});

test("the state that is already on asks for nothing; another asks for its data", () => {
  const entries = row("own", ["busy-week"]);
  const data = (key: string) => entries.find((one) => one.key === key);
  const busy = data("data:busy-week");
  const everyday = data("data:everyday");
  assert.ok(busy && everyday);
  const on = (shown: string, current: string) => ({
    shown,
    current,
  });
  const ask = (
    entry: (typeof entries)[number],
    shown: string,
    current: string,
  ) =>
    dataNeededBy(situations("own"), ["busy-week"], entry, on(shown, current));
  assert.equal(ask(busy, "data:busy-week", "busy-week"), null);
  assert.equal(ask(busy, "moment:0", "busy-week"), null);
  assert.equal(ask(busy, "moment:0", "everyday"), "busy-week");
  assert.equal(ask(everyday, "data:busy-week", "busy-week"), "everyday");
});

test("a pick that waits for its data is not on yet: the one that was on stays marked and the picked one loads", () => {
  const entries = row("own", ["busy-week"]);
  const picks = { now: "data:busy-week", before: "moment:1" };
  const waiting = { asking: true, switching: undefined };
  assert.equal(isLoading(entries, picks.now, waiting), true);
  assert.equal(markedKey(entries, picks, "everyday", true), "moment:1");
  // The prototype starts again for that data set (the answer came).
  assert.equal(
    isLoading(entries, picks.now, { asking: false, switching: "busy-week" }),
    true,
  );
  // It is there: the picked one is on.
  const done = { asking: false, switching: undefined };
  assert.equal(isLoading(entries, picks.now, done), false);
  assert.equal(markedKey(entries, picks, "busy-week", false), picks.now);
  // Another data set being made is not the picked one's loading.
  assert.equal(
    isLoading(entries, "moment:0", { asking: false, switching: "busy-week" }),
    false,
  );
  assert.equal(dataOf(entries.find(({ key }) => key === "moment:0")), null);
});
