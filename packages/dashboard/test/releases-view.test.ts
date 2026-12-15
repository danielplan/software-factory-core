import assert from "node:assert/strict";
import { test } from "node:test";

import type { ReleasesView } from "../src/api/client.ts";
import { ENGLISH } from "../src/i18n/messages.ts";
import { placeOf } from "../src/lib/routes.ts";
import {
  bumpOf,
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
    why: "Only fixes and improvements since 1.4.2",
    declared: null,
    notes: null,
    ...over,
  },
  past: [],
  raising: null,
  hook: false,
  after: null,
});

test("the page is in the menu's address list and has its words", () => {
  assert.deepEqual(placeOf("/releases"), { page: "releases", open: null });
  assert.equal(ENGLISH("shell.pages.releases"), "Releases");
  assert.equal(
    ENGLISH("releases.releaseNow", { number: "1.4.3" }),
    "Release 1.4.3",
  );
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

test("the line beside the number is the kobold's reason, or why there is none", () => {
  assert.deepEqual(whyOf(ready({}, "1.4.2"), "1.4.3"), {
    kind: "said",
    text: "Only fixes and improvements since 1.4.2",
  });
  assert.deepEqual(whyOf(ready({ why: null }, "1.4.2"), "1.4.3"), {
    kind: "unknown",
  });
  assert.deepEqual(whyOf(ready({ next: "0.1.0", why: null }, null), "0.1.0"), {
    kind: "first",
  });
  assert.deepEqual(whyOf(ready({ merged: [], why: null }, "1.4.2"), ""), {
    kind: "nothing",
  });
});

test("the kobold's reason is shown only beside a number that goes up the same way", () => {
  const view = ready({}, "1.4.2");
  assert.equal(whyOf(view, "1.4.4").kind, "said", "another patch fits");
  assert.deepEqual(whyOf(view, "1.5.0"), {
    kind: "chosen",
    suggested: "1.4.3",
  });
  const declared = ready(
    { next: "1.5.0", why: null, declared: "1.5.0" },
    "1.4.2",
  );
  assert.deepEqual(whyOf(declared, "1.5.0"), { kind: "declared" });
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
