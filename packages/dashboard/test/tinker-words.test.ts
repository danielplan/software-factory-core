import assert from "node:assert/strict";
import { test } from "node:test";

import type { VersionRun } from "../src/api/client.ts";
import { messagesIn } from "../src/i18n/messages.ts";
import {
  clockOf,
  headlineOf,
  jobNow,
  timeOf,
} from "../src/extensions/explorations/tinker-words.ts";

// What Tinker's message in the chat says, for each state of its job.

const en = messagesIn("en");
const job = {
  id: "j1",
  prototype: "B",
  act: "change" as const,
  state: "working" as const,
  since: "2026-12-03T10:00:00.000Z",
};
const making = { version: "B", making: true } as VersionRun;

test("Tinker's message says what it is on, how it went, and how long it took", () => {
  assert.equal(jobNow(job, making), "working");
  // Still marked at work, but the prototype is not being made any more.
  assert.equal(jobNow(job, undefined), "stopped");
  assert.equal(headlineOf(job, "working", en), "Changing prototype B");
  assert.equal(
    headlineOf(job, "done", en),
    "Changed prototype B. It's on the board.",
  );
  const made = { ...job, act: "make" as const };
  assert.equal(headlineOf(made, "working", en), "Making prototype B");
  assert.equal(
    headlineOf(made, "done", en),
    "Made prototype B. It's on the board.",
  );
  assert.match(headlineOf(made, "failed", en), /could not make prototype B/);
  assert.match(headlineOf(job, "failed", en), /could not finish changing/);
  assert.match(headlineOf(job, "down", en), /does not start/);
  assert.match(headlineOf(job, "stopped", en), /stopped before/);
  const over = { ...job, state: "done" as const, seconds: 125 };
  assert.equal(jobNow(over, making), "done");
  assert.equal(clockOf(over, "done", 0), 125);
  assert.equal(clockOf(job, "stopped", 0), null);
  assert.equal(clockOf(job, "working", Date.parse(job.since) + 34_000), 34);
  assert.equal(timeOf(34.4, en), "34 s");
  assert.equal(timeOf(125, en), "2 min 5 s");
});
