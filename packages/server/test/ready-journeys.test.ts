import assert from "node:assert/strict";
import { test } from "node:test";

import { askSchema, type Board } from "@software-factory/core";

import { askOf } from "../src/extensions/explorations/asks.ts";

const EMPTY_BOARD: Board = { things: [], links: [] };

// What they'll get, drawn: the journeys with what each step needs, and what
// was settled, beside the two to four lines (the plan Doodle checked before
// it showed this).

const lines = [
  "Interviews are heard as speech",
  "A missing model is installed",
];
const journeys = [
  {
    name: "Add an interview",
    steps: [
      { step: "Record it", needs: "the microphone" },
      {
        step: "Hear it as text",
        needs: "a speech model (1.6 GB), Install offered",
      },
    ],
  },
];

test("the ready card keeps the journeys and what was settled", () => {
  const ask = askOf(
    { kind: "ready", lines, journeys, settled: ["Install on an old install"] },
    EMPTY_BOARD,
  );
  assert.ok(ask.kind === "ready");
  assert.deepEqual(ask.journeys, journeys);
  assert.deepEqual(ask.settled, ["Install on an old install"]);
  assert.ok(askSchema.safeParse(ask).success);
});

test("without journeys the ready card is as it was", () => {
  const ask = askOf({ kind: "ready", lines }, EMPTY_BOARD);
  assert.deepEqual({ ...ask, id: "" }, { id: "", kind: "ready", lines });
});

test("a journey with no steps, or too many, is refused with why", () => {
  assert.throws(
    () =>
      askOf(
        { kind: "ready", lines, journeys: [{ name: "Empty", steps: [] }] },
        EMPTY_BOARD,
      ),
    /steps/,
  );
  const many = Array.from({ length: 5 }, (_, at) => ({
    name: `Journey ${String(at)}`,
    steps: [{ step: "One" }],
  }));
  assert.throws(
    () => askOf({ kind: "ready", lines, journeys: many }, EMPTY_BOARD),
    /journeys/,
  );
});
