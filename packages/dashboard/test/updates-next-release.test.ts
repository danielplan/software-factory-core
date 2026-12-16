import assert from "node:assert/strict";
import { test } from "node:test";

import { messagesIn } from "../src/i18n/messages.ts";
import {
  updateRow,
  updatesSummary,
} from "../src/features/updates/updates-model.ts";

// Kobble's own factory runs a release while main moves on: Settings ›
// Updates says how many changes wait for the next release, quietly (#636).
const quiet = {
  byItself: false,
  looking: false,
  updating: false,
  waiting: { count: 0, titles: [] },
  blocked: null,
  offline: false,
  lastLookAt: null,
  lastUpdate: null,
  step: null,
  release: {
    newest: null,
    pullRequest: null,
    upgrading: null,
    problem: null,
    unreleased: 0,
  },
};

const merged = (unreleased: number) => ({
  ...quiet,
  release: { ...quiet.release, unreleased },
});

test("nothing is said while the running release has everything merged", () => {
  assert.equal(updatesSummary(quiet).nextRelease, null);
});

test("merged changes are counted as coming with the next release", () => {
  assert.equal(
    updatesSummary(merged(7)).nextRelease,
    "7 changes merged, in the next release",
  );
  assert.equal(
    updatesSummary(merged(1)).nextRelease,
    "1 change merged, in the next release",
  );
});

test("the line is said in Italian and German too", () => {
  for (const locale of ["it", "de"] as const) {
    const said = updatesSummary(merged(3), {
      m: messagesIn(locale),
      locale,
    }).nextRelease;
    assert.ok(said?.includes("3"), locale);
    assert.notEqual(said, updatesSummary(merged(3)).nextRelease, locale);
  }
});

test("there is no button for them and no row in the sidebar", () => {
  assert.equal(updatesSummary(merged(7)).canUpdate, false);
  assert.equal(updateRow(merged(7)), null);
});
