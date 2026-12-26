import assert from "node:assert/strict";
import { test } from "node:test";

import type { TryItView } from "../src/api/schemas/factory.ts";
import {
  tryTabNumber,
  tryTabOf,
  tryTabPath,
  webAddress,
} from "../src/extensions/factory/try-tab.ts";

// The tab "Try it" opens: what it shows, never an empty page.

const view = (over: Partial<TryItView>): TryItView => ({
  canRun: true,
  state: "idle",
  step: null,
  url: null,
  phone: null,
  commit: null,
  problem: null,
  note: null,
  until: null,
  ...over,
});

test("the tab has an address of its own that names the card", () => {
  assert.equal(tryTabPath(708), "/factory/try/708");
  assert.equal(tryTabNumber("try/708"), 708);
  for (const other of [null, "flow", "try/", "try/x", "try/7/8"])
    assert.equal(tryTabNumber(other), null);
});

test("until the press is answered it is starting, whatever was there before", () => {
  const old = view({ state: "failed", problem: "An old failure." });
  for (const before of [null, view({}), old])
    assert.deepEqual(tryTabOf(before, null), {
      show: "starting",
      step: null,
    });
});

test("while the copy starts it says the step it is on", () => {
  const starting = view({ state: "starting", step: "packages" });
  assert.deepEqual(tryTabOf(starting, { problem: null }), {
    show: "starting",
    step: "packages",
  });
});

test("when the start fails it shows the reason, the same as the card", () => {
  const failed = view({ state: "failed", problem: "It could not start: x" });
  assert.deepEqual(tryTabOf(failed, { problem: null }), {
    show: "failed",
    problem: "It could not start: x",
  });
});

test("a press the factory refuses shows why", () => {
  const refused = { problem: "#708 is not in Review." };
  assert.deepEqual(tryTabOf(null, refused), {
    show: "failed",
    problem: "#708 is not in Review.",
  });
});

test("once it runs the tab goes to the address", () => {
  const running = view({ state: "running", url: "http://127.0.0.1:20099/" });
  assert.deepEqual(tryTabOf(running, { problem: null }), {
    show: "there",
    url: "http://127.0.0.1:20099/",
  });
});

test("a copy stopped meanwhile is said, not left starting for good", () => {
  assert.deepEqual(tryTabOf(view({}), { problem: null }), { show: "stopped" });
});

test("a phone app's tab stays, with the phone's address and the web versions", () => {
  const url = "http://127.0.0.1:20099/";
  const phone = { cannot: "expo-go" as const, screens: [{ name: "App", url }] };
  const running = view({ state: "running", url, phone });
  assert.deepEqual(tryTabOf(running, { problem: null }), {
    show: "phone",
    phone,
  });
});

test("the web version's address is this computer's for a device on the network", () => {
  const url = "https://127.0.0.1:20099/orders";
  assert.equal(webAddress(url, "127.0.0.1"), url);
  assert.equal(webAddress(url, "localhost"), url);
  assert.equal(
    webAddress(url, "kobble.local"),
    "https://kobble.local:20099/orders",
  );
});
