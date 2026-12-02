import assert from "node:assert/strict";
import { test } from "node:test";

import type { PersonaTest } from "@software-factory/core";

import type { TestsPlug } from "../src/plugs/tests.ts";
import { testPrototype } from "../src/extensions/explorations/test-prototype.ts";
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
