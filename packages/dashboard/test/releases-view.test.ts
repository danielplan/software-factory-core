import assert from "node:assert/strict";
import { test } from "node:test";

import type { ReleasesView } from "../src/api/client.ts";
import { ENGLISH } from "../src/i18n/messages.ts";
import { placeOf } from "../src/lib/routes.ts";
import {
  askedSomething,
  bumpOf,
  goingOf,
  highlightsOf,
  problemWith,
  shownOf,
  whyOf,
} from "../src/extensions/releases/view.ts";

type Ready = Extract<ReleasesView, { connected: true }>;

const ready = (over: Partial<Ready["coming"]>, last: string | null): Ready => ({
  connected: true,
  repository: "acme/shop",
  last,
  coming: {
    merged: [
      {
        number: 7,
        title: "Crash on empty cart",
        url: "https://github.com/acme/shop/pull/7",
        type: "bug",
      },
    ],
    next: "1.4.3",
    suggested: "1.4.3",
    chosen: false,
    why: "Only fixes and improvements since 1.4.2",
    declared: null,
    raises: false,
    notes: null,
    written: false,
    packing: false,
    seen: "abc",
    ...over,
  },
  past: [],
  runs: [],
  raising: null,
  hook: false,
  after: null,
});

test("the page is in the menu's address list and has its words", () => {
  assert.deepEqual(placeOf("/shipping"), { page: "releases", open: null });
  assert.equal(ENGLISH("shell.pages.releases"), "Shipping");
  assert.equal(ENGLISH("releases.ship", { number: "1.4.3" }), "Ship 1.4.3");
});

test("the page is loading, in a problem, without a repository, or ready", () => {
  assert.deepEqual(shownOf({ data: null, problem: null }), {
    state: "loading",
  });
  assert.deepEqual(shownOf({ data: null, problem: "No network" }), {
    state: "problem",
    text: "No network",
  });
  assert.deepEqual(
    shownOf({ data: { connected: false, problem: "x" }, problem: null }),
    { state: "no-repository" },
  );
  const view = ready({}, "1.4.2");
  assert.deepEqual(shownOf({ data: view, problem: null }), {
    state: "ready",
    view,
  });
});

test("the line beside the number says why: chosen, Parcel's reason, or why there is none", () => {
  assert.deepEqual(whyOf(ready({}, "1.4.2")), {
    kind: "said",
    text: "Only fixes and improvements since 1.4.2",
  });
  assert.deepEqual(whyOf(ready({ chosen: true }, "1.4.2")), {
    kind: "chosen",
  });
  assert.deepEqual(whyOf(ready({ why: null }, "1.4.2")), { kind: "unknown" });
  assert.deepEqual(whyOf(ready({ next: "0.1.0", why: null }, null)), {
    kind: "first",
  });
  assert.deepEqual(
    whyOf(ready({ next: "1.5.0", why: null, declared: "1.5.0" }, "1.4.2")),
    { kind: "declared" },
  );
  assert.deepEqual(whyOf(ready({ next: null, why: null }, "1.4.2")), {
    kind: "nothing",
  });
});

test("how the last release goes: a running or failed step, else shipped", () => {
  const run = {
    id: 1,
    name: "Deploy",
    url: "u",
    said: null,
    again: true,
  };
  const view = ready({}, "1.4.2");
  assert.equal(goingOf(view), "shipped");
  assert.equal(
    goingOf({ ...view, runs: [{ ...run, state: "failed" }] }),
    "failed",
  );
  assert.equal(
    goingOf({
      ...view,
      runs: [{ ...run, state: "failed" }],
      hook: true,
      after: { number: "1.4.2", state: "running", said: null },
    }),
    "running",
  );
});

test("a past release says its two main things, new first, and whether it asked something", () => {
  const notes =
    "- Fixed: **Crash.** x\n- New: **Export.** y\n- Changed: **Faster.** z";
  assert.deepEqual(highlightsOf(notes), ["Export", "Faster"]);
  assert.deepEqual(highlightsOf("Just text"), []);
  assert.equal(askedSomething("1.5.0", "1.4.3"), true);
  assert.equal(askedSomething("1.4.4", "1.4.3"), false);
  assert.equal(askedSomething("0.1.0", undefined), false);
});

test("how a number goes up from the last", () => {
  assert.equal(bumpOf("0.1.0", null), "first");
  assert.equal(bumpOf("1.4.3", "1.4.2"), "patch");
  assert.equal(bumpOf("1.5.0", "1.4.2"), "minor");
  assert.equal(bumpOf("2.0.0", "1.4.2"), "major");
  assert.equal(bumpOf("1.4.2", "1.4.2"), null);
  assert.equal(bumpOf("x", "1.4.2"), null);
});

test("a number typed is checked before Release now is allowed", () => {
  assert.equal(problemWith("1.5.0", "1.4.3"), null);
  assert.equal(problemWith(" 1.4.4 ", "1.4.3"), null);
  assert.equal(problemWith("0.0.1", null), null);
  assert.equal(problemWith("1.5", "1.4.3"), "not-a-number");
  assert.equal(problemWith("", "1.4.3"), "not-a-number");
  assert.equal(problemWith("1.4.3", "1.4.3"), "not-higher");
  assert.equal(problemWith("1.3.9", "1.4.3"), "not-higher");
  assert.equal(problemWith("2.0.0", "1.9.9"), null);
  assert.equal(problemWith("0.15.6", "0.15.5", "0.15.6"), null);
  assert.equal(problemWith("0.16.0", "0.15.5", "0.15.6"), "not-declared");
});
