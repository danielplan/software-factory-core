import assert from "node:assert/strict";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  tryingOut,
  tryOutSchema,
  tryOutShotFile,
  tryOutShots,
} from "../src/index.ts";

const AT = "2026-12-16T10:00:00.000Z";

test("a result with only its state and time reads, the rest empty", () => {
  const read = tryOutSchema.parse({ state: "seen", at: AT });
  assert.deepEqual(read.steps, []);
  // An earlier version also gave a cause and a file, which are left out.
  const earlier = { state: "seen", at: AT, cause: "Likely", file: "a.ts" };
  assert.ok(!("cause" in tryOutSchema.parse(earlier)));
  assert.deepEqual(read.pictures, []);
  assert.deepEqual(read.others, []);
});

test("an unknown state or a picture outside the folder is refused", () => {
  assert.throws(() => tryOutSchema.parse({ state: "works", at: AT }));
  assert.throws(() =>
    tryOutSchema.parse({ state: "seen", at: AT, pictures: ["../x.png"] }),
  );
});

test("only waiting and running are still trying", () => {
  const state = (one: "waiting" | "running" | "seen" | "could-not") =>
    tryOutSchema.parse({ state: one, at: AT });
  assert.equal(tryingOut(state("waiting")), true);
  assert.equal(tryingOut(state("running")), true);
  assert.equal(tryingOut(state("seen")), false);
  assert.equal(tryingOut(state("could-not")), false);
  assert.equal(tryingOut(null), false);
});

test("pictures are kept per thing, under the signals, and found by name", () => {
  const root = mkdtempSync(join(tmpdir(), "tryout-"));
  const folder = tryOutShots(root, "G-3");
  assert.ok(folder.includes(join("signals", "tryouts", "G-3")));
  assert.ok(existsSync(folder));
  writeFileSync(join(folder, "after.png"), "x");
  assert.equal(
    tryOutShotFile(root, "G-3", "after.png"),
    join(folder, "after.png"),
  );
  assert.equal(tryOutShotFile(root, "G-3", "gone.png"), null);
  assert.equal(tryOutShotFile(root, "G-3", "../.sorting.json"), null);
  assert.equal(tryOutShotFile(root, "../G-3", "after.png"), null);
  assert.throws(() => tryOutShots(root, "../etc"));
});
