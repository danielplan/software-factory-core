import assert from "node:assert/strict";
import { test } from "node:test";

import { askSchema, type Board } from "@software-factory/core";

import { askOf } from "../src/extensions/explorations/ask-of.ts";

const EMPTY_BOARD: Board = { things: [], links: [] };

// The summary before a hand-off: what they'll get in two to four short
// lines, and nothing else. The journeys, needs, settled points and checks
// stay in the plan, for the builder and Doodle.

const lines = [
  "Interviews are heard as speech",
  "A missing model is installed",
];

test("the ready card keeps its lines, trimmed, and nothing else", () => {
  const ask = askOf(
    { kind: "ready", lines: lines.map((one) => `  ${one}  `) },
    EMPTY_BOARD,
  );
  assert.deepEqual({ ...ask, id: "" }, { id: "", kind: "ready", lines });
  assert.ok(askSchema.safeParse(ask).success);
});

test("fewer than two or more than four lines is refused with why", () => {
  const five = Array.from({ length: 5 }, (_, at) => `Line ${String(at)}`);
  for (const given of [five, ["Only one"]])
    assert.throws(
      () => askOf({ kind: "ready", lines: given }, EMPTY_BOARD),
      /lines/,
    );
});

test("a card from the journeys, settled or checks summary still reads, as its lines", () => {
  const older = {
    id: "ask-1",
    kind: "ready",
    lines,
    journeys: [{ name: "Add", steps: [{ step: "Record" }] }],
    settled: ["Install offered"],
    checks: ["Old installs get an Install"],
  };
  const read = askSchema.safeParse(older);
  assert.ok(read.success);
  assert.deepEqual(read.data, { id: "ask-1", kind: "ready", lines });
});
