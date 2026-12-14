import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { MIGRATIONS } from "../src/upgrade/migrations.ts";
import { prototypeResetSaid } from "../src/upgrade/prototype-reset.ts";

// 0.15.34: a factory with a prototype start but no reset is told, in a line,
// to add one; one with a reset, or with no prototype setup, hears nothing.

function rootWith(prototype?: object): string {
  const root = join(mkdtempSync(join(tmpdir(), "upgrade-reset-")), "factory");
  mkdirSync(root, { recursive: true });
  writeFileSync(
    join(root, "factory.json"),
    JSON.stringify({ name: "Acme", prototype }),
  );
  return root;
}

test("the migration is part of 0.15.34", () => {
  assert.ok(
    MIGRATIONS.some(
      (m) => m.version === "0.15.34" && m.run === prototypeResetSaid,
    ),
  );
});

test("a start without a reset is left to the owner, in a line", () => {
  const { done, left } = prototypeResetSaid({
    root: rootWith({ start: "npm run proto" }),
  });
  assert.deepEqual(done, []);
  assert.equal(left.length, 1);
  assert.match(left[0] ?? "", /prototype\.reset/);
});

test("a factory with a reset, or with no prototype setup, hears nothing", () => {
  const quiet = { done: [], left: [] };
  assert.deepEqual(
    prototypeResetSaid({
      root: rootWith({
        start: "npm run proto",
        reset: "npm run proto -- --reseed",
      }),
    }),
    quiet,
  );
  assert.deepEqual(prototypeResetSaid({ root: rootWith() }), quiet);
});
