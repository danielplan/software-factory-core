import assert from "node:assert/strict";
import { test } from "node:test";

import {
  situationOf,
  switchShown,
} from "../src/extensions/explorations/board/situation-view.ts";

const names = [
  { key: "first-visit", name: "A first visit", about: "" },
  { key: "busy-week", name: "A busy week", about: "" },
];

test("the switch shows only for a product that changes with situations, and with a choice", () => {
  assert.equal(
    switchShown({ kind: null, names: [], current: null, switches: 0 }),
    false,
  );
  // Names without a way to use them show nothing.
  assert.equal(
    switchShown({ kind: null, names, current: null, switches: 0 }),
    false,
  );
  assert.equal(
    switchShown({
      kind: "world",
      names: names.slice(0, 1),
      current: null,
      switches: 0,
    }),
    false,
  );
  assert.equal(
    switchShown({ kind: "world", names, current: null, switches: 0 }),
    true,
  );
  assert.equal(
    switchShown({ kind: "own", names, current: null, switches: 0 }),
    true,
  );
});

test("a world is shared, a prototype with its own demo is in the situation it was switched to", () => {
  const world = {
    kind: "world" as const,
    names,
    current: "busy-week",
    switches: 0,
  };
  assert.equal(situationOf(world, { situation: "first-visit" }), "busy-week");
  const own = {
    kind: "own" as const,
    names,
    current: "first-visit",
    switches: 0,
  };
  assert.equal(situationOf(own, { situation: "busy-week" }), "busy-week");
  assert.equal(situationOf(own, {}), "first-visit");
  assert.equal(situationOf(own, undefined), "first-visit");
});
