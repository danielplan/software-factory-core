import assert from "node:assert/strict";
import { test } from "node:test";

import {
  offered,
  otherStates,
  situationOf,
  stateOf,
  switchShown,
} from "../src/extensions/explorations/board/situation-view.ts";

const names = [
  { key: "everyday", name: "An everyday day", about: "" },
  { key: "busy-week", name: "A busy week", about: "" },
  { key: "empty", name: "Empty", about: "" },
];

const world = (over: { reads?: boolean; current?: string | null } = {}) => ({
  kind: "world" as const,
  names,
  current: over.current ?? null,
  reads: over.reads ?? false,
  switches: 0,
});

test("the switch shows once there is a choice, for a page that follows the world", () => {
  assert.equal(
    switchShown({ ...world({ reads: true }), names: [] }, []),
    false,
  );
  assert.equal(
    switchShown({ ...world({ reads: true }), names: names.slice(0, 1) }, []),
    false,
  );
  assert.equal(switchShown(world({ reads: true }), []), true);
  assert.equal(switchShown({ ...world(), kind: "own", reads: true }, []), true);
});

test("a page that reads neither the world nor ?state= shows no switch", () => {
  assert.equal(switchShown(world({ reads: false }), []), false);
  assert.equal(switchShown(world({ reads: false }), ["unrelated"]), false);
});

test("a page that reads only ?state= offers the situations it names, and its own start", () => {
  const some = offered(world(), ["busy-week"]);
  assert.deepEqual(
    some.map(({ key }) => key),
    ["everyday", "busy-week"],
  );
  assert.equal(switchShown(world(), ["busy-week"]), true);
  assert.deepEqual(
    offered(world({ reads: true }), ["busy-week"]).map(({ key }) => key),
    ["everyday", "busy-week", "empty"],
  );
});

test("a world is shared, a prototype with its own demo is in the situation it was switched to", () => {
  const shared = world({ current: "busy-week" });
  assert.equal(situationOf(shared, { situation: "everyday" }), "busy-week");
  const own = {
    ...world({ current: "everyday", reads: true }),
    kind: "own" as const,
  };
  assert.equal(situationOf(own, { situation: "busy-week" }), "busy-week");
  assert.equal(situationOf(own, {}), "everyday");
  assert.equal(situationOf(own, undefined), "everyday");
});

test("the data row keeps the states that are not situations", () => {
  assert.deepEqual(
    otherStates(world(), ["busy-week", "slow", "empty", "broken"]),
    ["slow", "broken"],
  );
});

test("the page opens at the situation it is in when it names it as a state", () => {
  const states = ["busy-week", "slow"];
  assert.equal(stateOf(world(), states, "", "busy-week"), "busy-week");
  // One it does not name, and the everyday start, ask for nothing.
  assert.equal(stateOf(world(), states, "", "empty"), "");
  assert.equal(stateOf(world(), states, "", "everyday"), "");
  assert.equal(stateOf(world(), states, "", null), "");
  // A state picked in the data row wins.
  assert.equal(stateOf(world(), states, "slow", "busy-week"), "slow");
  // A prototype with its own demo is started again, never asked by address.
  const own = { ...world({ reads: true }), kind: "own" as const };
  assert.equal(stateOf(own, states, "", "busy-week"), "");
});
