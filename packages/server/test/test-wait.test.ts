import assert from "node:assert/strict";
import { test } from "node:test";

import type { PersonaTest } from "@software-factory/core";

import type { TestsPlug } from "../src/plugs/tests.ts";
import { explorationOf } from "../src/extensions/explorations/actions.ts";
import { ExplorationPrototypes } from "../src/extensions/explorations/prototypes.ts";
import { testPrototype } from "../src/extensions/explorations/test-prototype.ts";
import { prototypeOf } from "../src/extensions/explorations/versions.ts";
import type { ExplorationWorlds } from "../src/extensions/explorations/worlds.ts";
import { testingNow } from "../src/extensions/explorations/test-wait.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// A persona's test and the maker never work on the same prototype at once:
// the persona would meet a page that is gone, or half changed.

function testsWith(status: () => PersonaTest["status"]) {
  const started: unknown[] = [];
  const plug: TestsPlug = {
    of: (ids) => ids.map((id) => ({ id, status: status() }) as PersonaTest),
    now: () => [],
    start: (body) => {
      started.push(body);
      return { id: "T-0009", status: "queued" } as PersonaTest;
    },
  };
  return { plug, started };
}

test("a prototype the maker is changing is not tested", async () => {
  const factory = await explorationsFactory();
  try {
    const { plug, started } = testsWith(() => "queued");
    const body = { id: "X-1", key: "A", task: "Try it" };
    assert.throws(
      () => testPrototype(factory.store, plug, body, () => true),
      /being changed right now/,
    );
    assert.equal(started.length, 0);
    testPrototype(factory.store, plug, body, () => false);
    assert.equal(started.length, 1);
  } finally {
    await factory.close();
  }
});

test("whether a persona's test of a prototype is going on", () => {
  const { plug } = testsWith(() => "running");
  assert.equal(testingNow(plug, ["T-0001"]), true);
  assert.equal(testingNow(plug, []), false);
  assert.equal(testingNow(null, ["T-0001"]), false);
  assert.equal(testingNow(testsWith(() => "done").plug, ["T-0001"]), false);
});

type Factory = Awaited<ReturnType<typeof explorationsFactory>>;

// The prototypes of the example factory, with the tests given.
function prototypesOf(factory: Factory, plug: TestsPlug) {
  return new ExplorationPrototypes({
    project: factory.project,
    root: factory.root,
    claude: factory.claude,
    store: () => factory.store,
    worlds: {
      offered: () => false,
      startFor: () => undefined,
    } as unknown as ExplorationWorlds,
    onChange: () => undefined,
    testing: () => plug,
  });
}

const BY_TEXT = {
  name: "By text message",
  difference: "The link comes by text message instead.",
};

test("Doodle does not start on a prototype a persona is testing, and may once the test is done", async () => {
  const factory = await explorationsFactory();
  let status: PersonaTest["status"] = "running";
  const { plug } = testsWith(() => status);
  const prototypes = prototypesOf(factory, plug);
  try {
    // Prototype B has a persona's test (T-0003), going on now.
    const x1 = explorationOf(factory.store, "X-1");
    const before = prototypeOf(factory.store.board("X-1"), "B")?.variants
      ?.length;
    const refused = /persona is testing prototype B/;
    await assert.rejects(
      prototypes.start(x1, { prototype: "B", options: [] }),
      refused,
    );
    await assert.rejects(prototypes.variant(x1, "B", BY_TEXT), refused);
    await assert.rejects(prototypes.keep(x1, "B", "A"), refused);
    // Nothing changed: the prototype is not marked as built, no variant added.
    assert.equal(prototypes.mode.runOf("X-1", "B").making, false);
    assert.equal(
      prototypeOf(factory.store.board("X-1"), "B")?.variants?.length,
      before,
    );
    status = "done";
    await prototypes.variant(x1, "B", BY_TEXT);
    assert.equal(prototypes.mode.runOf("X-1", "B").making, true);
    await prototypes.finish(x1, { said: "Added it.", problem: null });
    assert.equal(prototypes.mode.runOf("X-1", "B").making, false);
  } finally {
    prototypes.close();
    await factory.close();
  }
});
