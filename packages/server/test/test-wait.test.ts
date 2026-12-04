import assert from "node:assert/strict";
import { test } from "node:test";

import type { PersonaTest } from "@software-factory/core";

import type { TestsPlug } from "../src/plugs/tests.ts";
import { explorationOf } from "../src/extensions/explorations/actions.ts";
import { ExplorationPrototypes } from "../src/extensions/explorations/prototypes.ts";
import { testPrototype } from "../src/extensions/explorations/test-prototype.ts";
import { prototypeOf } from "../src/extensions/explorations/versions.ts";
import type { ExplorationWorlds } from "../src/extensions/explorations/worlds.ts";
import {
  afterTests,
  testingNow,
} from "../src/extensions/explorations/test-wait.ts";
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
    factory.close();
  }
});

test("a change asked while a persona tests the prototype starts once the test is done", (context) => {
  context.mock.timers.enable({ apis: ["setInterval"] });
  let status: PersonaTest["status"] = "running";
  const { plug } = testsWith(() => status);
  assert.equal(testingNow(plug, ["T-0001"]), true);
  assert.equal(testingNow(plug, []), false);
  assert.equal(testingNow(null, ["T-0001"]), false);
  let started = 0;
  afterTests(
    () => plug,
    () => ["T-0001"],
    () => {
      started++;
    },
  );
  context.mock.timers.tick(5000);
  assert.equal(started, 0);
  status = "done";
  context.mock.timers.tick(5000);
  context.mock.timers.tick(5000);
  assert.equal(started, 1);
});

test("a variant added, or a variant kept, while a persona tests the prototype is made once the test is done", async (context) => {
  const factory = await explorationsFactory();
  context.mock.timers.enable({ apis: ["setInterval"] });
  let status: PersonaTest["status"] = "running";
  const { plug } = testsWith(() => status);
  const prototypes = new ExplorationPrototypes({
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
  try {
    // Prototype B has a persona's test (T-0003), going on now.
    const x1 = explorationOf(factory.store, "X-1");
    const added = prototypes.another(x1, "B", {
      name: "By text message",
      difference: "The link comes by text message instead.",
    });
    assert.equal(added.start, "afterTest");
    const kept = prototypes.deeper(x1, "B", added.key, []);
    assert.equal(kept.start, "afterTest");
    // The board says what was asked; the code the persona uses stays as it
    // was: Tinker does not start.
    assert.equal(prototypes.mode.runOf("X-1", "B").making, false);
    assert.equal(factory.seen.length, 0);
    assert.equal(
      prototypeOf(factory.store.board("X-1"), "B")?.variants?.[0]?.key,
      added.key,
    );
    context.mock.timers.tick(5000);
    assert.equal(prototypes.mode.runOf("X-1", "B").making, false);

    // The test is done: Tinker starts on the first, the second is next in
    // line (never two runs on the same copy at once).
    status = "done";
    context.mock.timers.tick(5000);
    assert.equal(prototypes.mode.runOf("X-1", "B").making, true);
    assert.match(prototypes.desk.waiting("X-1", "B") ?? "", /Keep variant/);
  } finally {
    prototypes.close();
    factory.close();
  }
});
