import assert from "node:assert/strict";
import { test } from "node:test";

import type { ExpertPoint, ExpertWork, Said } from "@software-factory/core";

import {
  settled,
  settlePoints,
} from "../src/extensions/explorations/expert-recover.ts";
import { experts, said } from "./expert-helpers.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// A point the Expert was doing when the server stopped must not stay on
// "doing": nothing is doing it any more.

const step = (name: string, done: boolean, more: Partial<ExpertWork> = {}) =>
  ({
    act: "add",
    kind: "note",
    name,
    thing: name,
    done,
    ...more,
  }) satisfies ExpertWork;

const point = (id: string, work: ExpertWork[]): Said => ({
  from: "expert",
  text: `Problem ${id}`,
  point: {
    id,
    area: "product",
    what: "w",
    todo: "t",
    change: "c",
    why: "y",
    state: "doing",
    work,
  } as ExpertPoint,
});

test("a point left on doing goes back to open with what it did; done when all its steps were over", () => {
  const messages = settled([
    { from: "you", text: "hello" },
    point("E-1", [step("note-2", true), step("prototype", false)]),
    point("E-2", []),
    point("E-3", [step("note-3", true), step("note-4", true)]),
    point("E-4", [step("A", true, { act: "prototype", failed: true })]),
  ]);
  assert.ok(messages);
  const states = messages
    .filter((one) => one.point)
    .map((one) => [one.point?.id, one.point?.state, one.point?.work?.length]);
  assert.deepEqual(states, [
    ["E-1", "open", 1],
    ["E-2", "open", 0],
    ["E-3", "done", 2],
    ["E-4", "open", 1],
  ]);
  // The point that was over gets its quiet line; the others none.
  assert.deepEqual(
    messages.filter((one) => one.changed).map((one) => one.changed),
    [{ point: "E-3", things: ["note-3", "note-4"] }],
  );
  assert.equal(settled(messages), null);
});

test("the stored conversations are settled when the explorations start, so the page never shows a point doing for ever", async () => {
  const factory = await explorationsFactory();
  try {
    factory.store.saveConversation("X-1", {
      session: null,
      messages: [point("E-1", [step("note-2", true)])],
    });
    settlePoints(() => factory.store);
    const [now] = experts(await said(factory));
    assert.equal(now?.point?.state, "done");
    assert.equal(experts(await said(factory)).at(-1)?.changed?.point, "E-1");
  } finally {
    await factory.close();
  }
});
