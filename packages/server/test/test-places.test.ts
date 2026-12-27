// The copy places each test process holds (scripts/test-ports.ts): with many
// cards' full runs at once every set can be taken for a moment, and a test
// file then waits for one instead of failing.

import assert from "node:assert/strict";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { holdPlaces, tryFor } from "../../../scripts/test-ports.ts";

const folder = () => mkdtempSync(join(tmpdir(), "places-"));

test("a test process that finds no free places waits for one", async () => {
  let tries = 0;
  const freedOnTheThird = () => Promise.resolve(++tries === 3);
  assert.equal(await tryFor(freedOnTheThird, 10_000, 1), true);
  assert.equal(tries, 3);
});

test("it gives up when none is freed in time", async () => {
  assert.equal(await tryFor(() => Promise.resolve(false), 20, 1), false);
});

test("with every set held, the places it gets later are its own", async () => {
  const marks = folder();
  let asked = 0;
  // The 24 sets are all held the first time round, then the first is free.
  await holdPlaces(marks, {
    take: () => Promise.resolve(++asked > 24),
    everyMs: 1,
  });

  assert.equal(asked, 25);
  assert.ok(existsSync(join(marks, "1")), "the others' places are marked");
  assert.ok(!existsSync(join(marks, "25")), "its own are not");
});

test("a test process gives up when no set comes free", async () => {
  await assert.rejects(
    holdPlaces(folder(), {
      take: () => Promise.resolve(false),
      waitMs: 20,
      everyMs: 1,
    }),
    /No free copy places/,
  );
});
