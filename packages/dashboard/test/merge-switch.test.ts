import assert from "node:assert/strict";
import { test } from "node:test";

import type { State } from "../src/api/schemas/state.ts";
import {
  mergeLine,
  mergeSwitch,
  mergeSwitchSaved,
} from "../src/extensions/factory/merge-switch.ts";

// Merge by itself, at the head of Review, is the builder's setting "When a
// card passes its checks": on when it says merge, saved through Settings.

function factoryWith(value: string | null): State {
  return {
    mode: "factory",
    settings: [
      {
        id: "builder",
        fields: [{ key: "FACTORY_MERGE_ON_GREEN", value }],
      },
    ],
  } as unknown as State;
}

test("Merge by itself shows the builder's setting, and saves it through Settings", () => {
  assert.deepEqual(mergeSwitch(factoryWith("merge")), { on: true });
  assert.deepEqual(mergeSwitch(factoryWith("")), { on: false });
  assert.deepEqual(mergeSwitch(factoryWith(null)), { on: false });
  // Not shown before the state is read, or without the setting.
  assert.equal(mergeSwitch(null), null);
  assert.equal(
    mergeSwitch({ mode: "factory", settings: [] } as unknown as State),
    null,
  );
  assert.deepEqual(mergeSwitchSaved(true), {
    group: "builder",
    values: { FACTORY_MERGE_ON_GREEN: "merge" },
  });
  assert.deepEqual(mergeSwitchSaved(false).values, {
    FACTORY_MERGE_ON_GREEN: "",
  });
});

test("the line under Review's name says what waits there", () => {
  assert.equal(mergeLine(true, 2), "needYou");
  assert.equal(mergeLine(true, 0), "proven");
  assert.equal(mergeLine(false, 2), "everyCard");
  assert.equal(mergeLine(false, 0), "everyCard");
});
