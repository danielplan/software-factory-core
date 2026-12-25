import assert from "node:assert/strict";
import { test } from "node:test";

import { liveEventSchema, signalFromEvent } from "../src/kobble/live.ts";

const EVENT = {
  id: "ev-1",
  at: "2026-12-16T10:00:00Z",
  kind: "error",
  customer: null,
  text: "It broke.",
} as const;

test("a live event's version is kept; without one the signal has none", () => {
  const withOne = liveEventSchema.parse({ ...EVENT, version: "2.3.0" });
  assert.equal(signalFromEvent(withOne, "S-0001", []).version, "2.3.0");
  const without = signalFromEvent(liveEventSchema.parse(EVENT), "S-0001", []);
  assert.ok(!("version" in without));
});
