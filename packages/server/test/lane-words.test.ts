import assert from "node:assert/strict";
import { test } from "node:test";

import { laneWords } from "../src/extensions/explorations/lane-words.ts";
import type { Made } from "../src/extensions/explorations/versions.ts";

// Doodle and the Expert read the ideas on the board, not every change.

type Version = NonNullable<Made["history"]>[number];

const at = "1970-01-01T00:00:00.000Z";
const way = (key: string, name: string) => ({ key, name, difference: "" });
const ways = [way("A", "Phone"), way("B", "Email")];

const prototype = (history: Version[]): Made => ({
  id: "p",
  kind: "prototype",
  key: "A",
  name: "Home",
  difference: "",
  branch: "proto/X-1-a",
  tests: [],
  agreed: false,
  place: null,
  by: "kobold",
  history,
});

const changed = (commit: string, more: Partial<Version> = {}): Version => ({
  at,
  kind: "changed",
  commit,
  what: `Change ${commit.slice(0, 1)}`,
  ...more,
});

const start: Version[] = [
  { at, kind: "made", commit: "1111111", what: "Home", name: "Home" },
  changed("2222222"),
  changed("3333333"),
];

test("small changes count on the idea the team is on", () => {
  assert.match(
    laneWords(prototype(start)),
    /now: Home \(2 changes, now version 3\), running$/,
  );
});

test("a new idea beside it: both compared, running", () => {
  const words = laneWords(
    prototype([...start, changed("4444444", { variants: ways })]),
  );
  assert.match(
    words,
    /now compared side by side.+: A · Phone \(3 changes, now version 4\); B · Email \(0 changes, now version 4\)/,
  );
});

test("the new idea kept goes on from the one it was compared with; going back undoes it", () => {
  const kept: Version[] = [
    ...start,
    changed("4444444", { variants: ways }),
    {
      at,
      kind: "chose",
      what: "Chose B over A",
      kept: ways[1],
      over: [way("A", "Phone")],
    },
    changed("5555555", { variant: "B" }),
  ];
  const words = laneWords(prototype(kept));
  assert.match(words, /\n {4}1\. A · Phone \(3 changes, now version 4\)\n/);
  assert.match(words, /now: B · Email \(1 change, now version 5\), running/);
  const undone = laneWords(
    prototype([
      ...kept,
      { ...changed("6666666"), kind: "back", from: "3333333" },
    ]),
  );
  assert.doesNotMatch(undone, /Email/);
  assert.match(undone, /now: A · Phone \(4 changes, now version 6\), running/);
});

test("a prototype not made yet has no idea words", () => {
  assert.equal(laneWords(prototype([])), "");
});
