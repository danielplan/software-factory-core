import assert from "node:assert/strict";
import { test } from "node:test";

import type { FactoryView } from "../src/api/schemas/factory.ts";
import { dropAfter, moved } from "../src/extensions/factory/card-order.ts";

// A card of To do dragged: where it lands, and the board meanwhile.

test("a dropped card comes after the one above it, or goes on top", () => {
  const own = [1, 2, 3];
  assert.equal(dropAfter(own, 3, 1, false), null);
  assert.equal(dropAfter(own, 3, 1, true), 1);
  assert.equal(dropAfter(own, 1, 2, true), 2);
  assert.equal(dropAfter(own, 1, 3, true), 3);
  // Dropped where it is: nothing to save.
  assert.equal(dropAfter(own, 2, 2, false), undefined);
  assert.equal(dropAfter(own, 2, 1, true), undefined);
  assert.equal(dropAfter(own, 2, 3, false), undefined);
  assert.equal(dropAfter(own, 1, 2, false), undefined);
  // Taken by the builder while it was dragged: still asked for.
  assert.equal(dropAfter([1, 2], 3, 1, false), null);
});

test("the board shows the moves not saved yet, in To do only", () => {
  const column = (id: string, ...numbers: number[]) => ({
    id,
    title: id,
    cards: numbers.map((number) => ({ number })),
  });
  const view = {
    columns: [column("todo", 1, 2, 3), column("review", 4)],
  } as unknown as FactoryView;

  const shown = moved(view, [
    { number: 3, after: null },
    { number: 1, after: 2 },
    // Gone meanwhile: left out.
    { number: 9, after: null },
    { number: 2, after: 9 },
  ]);

  assert.deepEqual(
    shown.columns[0]?.cards.map((card) => card.number),
    [3, 2, 1],
  );
  assert.equal(shown.columns[1], view.columns[1]);
  assert.equal(moved(view, []), view);
});
