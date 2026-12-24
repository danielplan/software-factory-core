import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { MIGRATIONS } from "../src/upgrade/migrations.ts";
import { scratchLeftOutSaid } from "../src/upgrade/scratch-left-out.ts";

// 0.16.5: a product's check settings are its own, so a project with products
// is told, in one line, what to add to them.

function rootWith(products?: string[]): string {
  const root = join(mkdtempSync(join(tmpdir(), "upgrade-scratch-")), "factory");
  mkdirSync(root, { recursive: true });
  writeFileSync(
    join(root, "factory.json"),
    JSON.stringify({ name: "Acme", products }),
  );
  return root;
}

test("the migration is part of 0.16.5", () => {
  assert.ok(
    MIGRATIONS.some(
      (m) => m.version === "0.16.5" && m.run === scratchLeftOutSaid,
    ),
  );
});

test("a project with products is told what to add, in one line", () => {
  const { done, left } = scratchLeftOutSaid({ root: rootWith(["app"]) });
  assert.deepEqual(done, []);
  assert.equal(left.length, 1);
  assert.match(left[0] ?? "", /\*\*\/factory\/scratch\/\*\*/);
  assert.doesNotMatch(left[0] ?? "", /\n/);
});

test("a project without products hears nothing", () => {
  assert.deepEqual(scratchLeftOutSaid({ root: rootWith() }), {
    done: [],
    left: [],
  });
});
