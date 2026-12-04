import assert from "node:assert/strict";
import { test } from "node:test";

import {
  historyOf,
  type Made,
  PROTOTYPE_WIDTH,
  prototypeWidth,
  variantCardsOf,
} from "../src/extensions/explorations/board/variant-cards.ts";

// A prototype's variants are cards of their own, side by side, while there
// are two or more to compare; once one is chosen, the others' cards go.
// Its history lists every version, newest first, the current one marked.

const at = "2026-12-04T10:00:00.000Z";

const prototype = (more: Partial<Made> = {}): Made => ({
  id: "prototype-a",
  kind: "prototype",
  agreed: false,
  place: null,
  by: "kobold",
  key: "A",
  name: "Reminders",
  difference: "",
  branch: "proto/X-1-a",
  tests: [],
  ...more,
});

const two = [
  { key: "A", name: "By text", difference: "a text message" },
  { key: "B", name: "By email", difference: "an email" },
];

test("each variant is a card while there are two or more; one chosen leaves none", () => {
  const made = prototype({
    variants: two,
    variant: "A",
    history: [
      {
        at,
        kind: "made",
        commit: "1234567890abcdef",
        what: "Reminders",
        pictures: ["A", "B"],
      },
      { at, kind: "changed", commit: "fedcba0987654321", what: "Bigger" },
    ],
  });
  const cards = variantCardsOf(made, "X-1", "B");
  assert.deepEqual(
    cards.map((card) => [card.key, card.shown]),
    [
      ["A", false],
      ["B", true],
    ],
  );
  // The newest picture taken of each (the newest version has none yet).
  assert.equal(
    cards[1]?.picture,
    "/api/kobble/explorations/version-picture?id=X-1&name=A-1234567890ab-B.png",
  );
  // Two fit the usual width; four make it wider.
  assert.equal(prototypeWidth(made), PROTOTYPE_WIDTH);
  const four = [...two, ...two].map((one, at) => ({
    ...one,
    key: "ABCD"[at] ?? "A",
  }));
  assert.ok(prototypeWidth(prototype({ variants: four })) > PROTOTYPE_WIDTH);
  // Chosen: one variant left, no cards, the usual width.
  const chosen = prototype({ variants: [two[1]!], variant: "B" });
  assert.deepEqual(variantCardsOf(chosen, "X-1", "B"), []);
  assert.equal(prototypeWidth(chosen), PROTOTYPE_WIDTH);
  assert.deepEqual(variantCardsOf(prototype(), "X-1", ""), []);
});

test("the history: newest first, numbered, the current one marked, a choice without a number", () => {
  const made = prototype({
    history: [
      { at, kind: "made", commit: "1111111", what: "Reminders" },
      {
        at,
        kind: "chose",
        what: "Chose B over A",
        kept: two[1],
        over: [two[0]!],
      },
      {
        at,
        kind: "changed",
        commit: "2222222",
        what: "Bigger",
        pictures: [""],
      },
      { at, kind: "back", commit: "3333333", from: "1111111", what: "Back" },
    ],
  });
  const rows = historyOf(made, "X-1");
  assert.deepEqual(
    rows.map((row) => [row.version.kind, row.number, row.current]),
    [
      ["back", 3, true],
      ["changed", 2, false],
      ["chose", null, false],
      ["made", 1, false],
    ],
  );
  assert.equal(rows[0]?.back, 1);
  assert.equal(
    rows[1]?.picture,
    "/api/kobble/explorations/version-picture?id=X-1&name=A-2222222-base.png",
  );
  assert.equal(rows[3]?.picture, null);
  assert.deepEqual(historyOf(prototype(), "X-1"), []);
});
