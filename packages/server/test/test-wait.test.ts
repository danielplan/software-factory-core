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

// The prototypes of the example factory, with the tests given, and every
// change Tinker starts on, in order.
function prototypesOf(factory: Factory, plug: TestsPlug) {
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
  const started: string[] = [];
  prototypes.whenDone({
    started: (_exploration, _key, change) => {
      started.push(change ?? "");
    },
    queued: null,
    ready: null,
    failed: null,
  });
  return { prototypes, started };
}

const BY_TEXT = {
  name: "By text message",
  difference: "The link comes by text message instead.",
};

test("a variant added, or a variant kept, while a persona tests the prototype is made once the test is done", async (context) => {
  const factory = await explorationsFactory();
  context.mock.timers.enable({ apis: ["setInterval"] });
  let status: PersonaTest["status"] = "running";
  const { plug } = testsWith(() => status);
  const { prototypes } = prototypesOf(factory, plug);
  try {
    // Prototype B has a persona's test (T-0003), going on now.
    const x1 = explorationOf(factory.store, "X-1");
    const added = prototypes.another(x1, "B", BY_TEXT);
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
    await factory.close();
  }
});

test("what waited for a test starts in the order it was asked", async (context) => {
  const factory = await explorationsFactory();
  context.mock.timers.enable({ apis: ["setInterval"] });
  let status: PersonaTest["status"] = "running";
  const { plug } = testsWith(() => status);
  const { prototypes, started } = prototypesOf(factory, plug);
  try {
    // Another way at 0 s, a variant kept at 2.5 s, the test done at 6 s.
    const x1 = explorationOf(factory.store, "X-1");
    const added = prototypes.another(x1, "B", BY_TEXT);
    context.mock.timers.tick(2500);
    prototypes.deeper(x1, "B", added.key, []);
    context.mock.timers.tick(3500);
    status = "done";
    assert.equal(started.length, 0);
    context.mock.timers.tick(5000);
    // The one asked first starts first; the other waits in line behind it.
    assert.equal(started.length, 1);
    assert.match(started[0] ?? "", /^Add variant/);
    assert.match(prototypes.desk.waiting("X-1", "B") ?? "", /Keep variant/);
    assert.equal(prototypeOf(factory.store.board("X-1"), "B")?.held, undefined);
  } finally {
    prototypes.close();
    await factory.close();
  }
});

test("what waited for a test is kept on the board and picked up after a restart", async (context) => {
  const factory = await explorationsFactory();
  context.mock.timers.enable({ apis: ["setInterval"] });
  let status: PersonaTest["status"] = "running";
  const { plug } = testsWith(() => status);
  const before = prototypesOf(factory, plug);
  const x1 = explorationOf(factory.store, "X-1");
  const added = before.prototypes.another(x1, "B", BY_TEXT);
  before.prototypes.change(x1, "B", "Bigger buttons");
  // The factory closes while the test goes on.
  before.prototypes.close();
  const held = prototypeOf(factory.store.board("X-1"), "B")?.held ?? [];
  assert.equal(held.length, 2);
  assert.match(held[0] ?? "", new RegExp(`Add variant ${added.key}`));
  assert.equal(held[1], "Bigger buttons");

  // It starts again with the test still going on: what waited waits on.
  const after = prototypesOf(factory, plug);
  try {
    after.prototypes.pickUpCutOff();
    context.mock.timers.tick(5000);
    assert.equal(after.started.length, 0);
    status = "done";
    context.mock.timers.tick(5000);
    assert.match(after.started[0] ?? "", /^Add variant/);
    assert.equal(after.prototypes.desk.waiting("X-1", "B"), "Bigger buttons");
    assert.equal(prototypeOf(factory.store.board("X-1"), "B")?.held, undefined);
  } finally {
    after.prototypes.close();
    await factory.close();
  }
});

test("after a restart, what waited for a test that is over starts at once; a prototype taken off is not made", async () => {
  const factory = await explorationsFactory();
  const { plug } = testsWith(() => "done");
  const board = factory.store.board("X-1");
  const b = prototypeOf(board, "B")!;
  factory.store.saveBoard("X-1", {
    ...board,
    things: board.things.map((thing) =>
      thing.id === b.id ? { ...b, held: ["Bigger buttons"] } : thing,
    ),
  });
  const { prototypes, started } = prototypesOf(factory, plug);
  try {
    prototypes.pickUpCutOff();
    assert.deepEqual(started, ["Bigger buttons"]);
    assert.equal(prototypeOf(factory.store.board("X-1"), "B")?.held, undefined);
  } finally {
    prototypes.close();
  }
  // Taken off the board while it waited: nothing to make.
  const { prototypes: again, started: none } = prototypesOf(factory, plug);
  try {
    const now = factory.store.board("X-1");
    factory.store.saveBoard("X-1", {
      ...now,
      things: now.things.filter((thing) => thing.id !== b.id),
      links: now.links.filter((link) => link.from !== b.id && link.to !== b.id),
    });
    again.pickUpCutOff();
    assert.deepEqual(none, []);
  } finally {
    again.close();
    await factory.close();
  }
});
