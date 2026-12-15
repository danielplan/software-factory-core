import assert from "node:assert/strict";
import { test } from "node:test";

import { nextUpdate, ownBuild, reloadFor } from "../src/api/page-build.ts";

// A page left open while the factory was updated reloads itself once, onto
// the build the factory serves now (decision 0039).

test("a built page on an older build reloads, once per build", () => {
  assert.equal(
    reloadFor("/assets/index-old.js", "/assets/index-new.js", null),
    true,
  );
  // Already reloaded for this build: not again (no loop).
  assert.equal(
    reloadFor(
      "/assets/index-old.js",
      "/assets/index-new.js",
      "/assets/index-new.js",
    ),
    false,
  );
  // The same build: nothing to do.
  assert.equal(
    reloadFor("/assets/index-new.js", "/assets/index-new.js", null),
    false,
  );
});

test("the development server's page never reloads by itself", () => {
  assert.equal(reloadFor("/src/main.tsx", "/assets/index-new.js", null), false);
  assert.equal(reloadFor(null, "/assets/index-new.js", null), false);
  // A factory that serves no page (headless) says no build: nothing to follow.
  assert.equal(reloadFor("/assets/index-old.js", "", null), false);
});

test("the page's own build is the code its index.html loaded", () => {
  const doc = {
    querySelector: () => ({ getAttribute: () => "/assets/index-old.js" }),
  } as unknown as Document;
  assert.equal(ownBuild(doc), "/assets/index-old.js");
  const empty = { querySelector: () => null } as unknown as Document;
  assert.equal(ownBuild(empty), null);
});

// The page covers itself from the factory's "updating" until a factory
// answers again that started with a build; one that did not go away is the
// old factory still, so the cover stays (issue #561).
test("the cover lifts only when the factory answers again after it went away", () => {
  assert.equal(nextUpdate("none", "dropped"), "none");
  assert.equal(nextUpdate("none", "served"), "none");
  assert.equal(nextUpdate("none", "updating"), "announced");
  // The old factory may still answer right after it said "updating".
  assert.equal(nextUpdate("announced", "served"), "announced");
  assert.equal(nextUpdate("announced", "dropped"), "away");
  assert.equal(nextUpdate("away", "dropped"), "away");
  assert.equal(nextUpdate("away", "served"), "none");
  // The factory says "updating" again: the cover never gives up.
  assert.equal(nextUpdate("away", "updating"), "announced");
});
