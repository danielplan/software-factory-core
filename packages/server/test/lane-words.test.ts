import assert from "node:assert/strict";
import { test } from "node:test";

import { laneWords } from "../src/extensions/explorations/lane-words.ts";
import type { Made } from "../src/extensions/explorations/versions.ts";

const at = "1970-01-01T00:00:00.000Z";
const ways = [
  { key: "A", name: "Phone", difference: "" },
  { key: "B", name: "Email", difference: "" },
];

const prototype = (history: NonNullable<Made["history"]>): Made => ({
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

test("a lane of one row names its versions and its running tip", () => {
  const words = laneWords(
    prototype([
      { at, kind: "made", commit: "1111111", what: "Home" },
      { at, kind: "changed", commit: "2222222", what: "Bigger" },
      {
        at,
        kind: "back",
        commit: "3333333",
        what: "Back to 1",
        from: "1111111",
      },
    ]),
  );
  assert.match(
    words,
    /lane, left to right:\n {4}row 1: v1 → v2 → v3 \[tip, running\]$/,
  );
});

test("exploring from an earlier version starts a row off it", () => {
  const words = laneWords(
    prototype([
      { at, kind: "made", commit: "1111111", what: "Home" },
      { at, kind: "changed", commit: "2222222", what: "Bigger" },
      { at, kind: "changed", commit: "3333333", what: "Calm", on: "1111111" },
      { at, kind: "changed", commit: "4444444", what: "Calmer" },
    ]),
  );
  assert.match(words, /row 1: v1 → v2 \[tip, a picture\]/);
  assert.match(words, /row 2 \(explored off v1\): v3 → v4 \[tip, running\]/);
});

test("variants fork the lane; once picked the note sits on the fork", () => {
  const forked = prototype([
    { at, kind: "made", commit: "1111111", what: "Home" },
    {
      at,
      kind: "changed",
      commit: "2222222",
      what: "Two ways",
      variants: ways,
    },
  ]);
  assert.match(
    laneWords(forked),
    /the tip forks after v1 into one row a variant \(A, B\), each tip running with Pick this/,
  );
  const picked = prototype([
    ...(forked.history ?? []),
    { at, kind: "chose", what: "Chose B (“Email”) over A (“Phone”)" },
    { at, kind: "changed", commit: "3333333", what: "Bigger" },
  ]);
  const words = laneWords(picked);
  assert.match(words, /row 1: v1 → v2 \(Chose B .+\) → v3 \[tip, running\]/);
  assert.doesNotMatch(words, /forks/);
});

test("a prototype not made yet has no lane words", () => {
  assert.equal(laneWords(prototype([])), "");
});
