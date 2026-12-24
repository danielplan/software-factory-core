import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { MIGRATIONS } from "../src/upgrade/migrations.ts";
import { scratchLeftOutSaid } from "../src/upgrade/scratch-left-out.ts";

// 0.16.5: a product's check settings are its own, so the upgrade says in one
// line what to add to those that do not name the scratch folder.

// A project whose product in app/ has the given check settings.
function rootWith(products?: string[], knip?: string): string {
  const project = mkdtempSync(join(tmpdir(), "upgrade-scratch-"));
  const root = join(project, "factory");
  mkdirSync(root, { recursive: true });
  mkdirSync(join(project, "app"));
  if (knip !== undefined)
    writeFileSync(join(project, "app", "knip.json"), knip);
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

test("settings that do not name the folder: what to add, in one line", () => {
  const { done, left } = scratchLeftOutSaid({
    root: rootWith(["app"], "{}"),
  });
  assert.deepEqual(done, []);
  assert.equal(left.length, 1);
  assert.match(left[0] ?? "", /\*\*\/factory\/scratch\/\*\*/);
  assert.doesNotMatch(left[0] ?? "", /\n/);
});

test("no products, no settings, or the folder named already: nothing", () => {
  const quiet = { done: [], left: [] };
  const named = '{ "ignore": ["**/factory/scratch/**"] }';
  for (const root of [rootWith(), rootWith(["app"]), rootWith(["app"], named)])
    assert.deepEqual(scratchLeftOutSaid({ root }), quiet);
});
