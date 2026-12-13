import assert from "node:assert/strict";
import { test } from "node:test";

import type { Thing } from "../src/extensions/explorations/board/nodes.ts";
import { handOffMissing } from "../src/extensions/explorations/hand-off-needs.ts";

// Hand off stays off until the board holds what the builder builds from, and
// the page says which of these is missing.

const thing = (fields: object): Thing => fields as Thing;
const prototype = (fields: object = {}) =>
  thing({ kind: "prototype", key: "A", agreed: false, ...fields });
const variants = [{ key: "A" }, { key: "B" }];

test("a board with several prototypes nobody agreed asks which one", () => {
  assert.equal(
    handOffMissing([
      thing({ kind: "choice", agreed: true }),
      prototype(),
      prototype({ key: "B" }),
    ]),
    "prototype",
  );
});

test("the only prototype on the board is the one to build, agreed or not", () => {
  assert.equal(
    handOffMissing([thing({ kind: "choice", agreed: true }), prototype()]),
    null,
  );
});

test("an agreed prototype with several variants asks for the variant", () => {
  assert.equal(
    handOffMissing([prototype({ agreed: true, variants })]),
    "variant",
  );
  assert.equal(
    handOffMissing([prototype({ agreed: true, variants, variant: "B" })]),
    null,
  );
});

test("an agreed prototype of one way only is ready", () => {
  assert.equal(handOffMissing([prototype({ agreed: true })]), null);
});

test("only a choice still open on the board holds the hand-off back, never the plan", () => {
  assert.equal(handOffMissing([]), null);
  assert.equal(
    handOffMissing([thing({ kind: "choice", chosen: null })]),
    "choice",
  );
  assert.equal(handOffMissing([thing({ kind: "choice", chosen: "A" })]), null);
  // Also with an agreed prototype: the team decides the choice first.
  assert.equal(
    handOffMissing([
      prototype({ agreed: true }),
      thing({ kind: "choice", chosen: null }),
    ]),
    "choice",
  );
});

test("a choice answered in its own way is open until it is answered", () => {
  const open = (mode: string, fields: object = {}) =>
    handOffMissing([thing({ kind: "choice", chosen: null, mode, ...fields })]);
  assert.equal(open("several"), "choice");
  assert.equal(open("several", { picked: [] }), null);
  assert.equal(open("scope"), "choice");
  assert.equal(open("scope", { scope: { A: "now" } }), null);
  assert.equal(open("order"), "choice");
  assert.equal(open("order", { order: ["A", "B"] }), null);
  assert.equal(open("amount"), "choice");
  assert.equal(open("amount", { amount: { value: null } }), "choice");
  assert.equal(open("amount", { amount: { value: 3 } }), null);
});

test("a prototype never made is left out, as the server leaves it out", () => {
  const unmade = ["A"];
  assert.equal(
    handOffMissing(
      [prototype({ agreed: false }), thing({ kind: "choice", chosen: "A" })],
      unmade,
    ),
    null,
  );
  assert.equal(handOffMissing([prototype({ agreed: false })], unmade), null);
});
