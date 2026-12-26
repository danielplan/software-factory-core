import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { MIGRATIONS } from "../src/upgrade/migrations.ts";
import { prototypeBackendSaid } from "../src/upgrade/prototype-backend.ts";

// 0.16.8: a factory with a prototype start is told, in a line, how it runs on
// the real backend; one whose start already uses the mocks, or with no
// prototype setup, hears nothing.

function rootWith(prototype?: object): string {
  const root = join(mkdtempSync(join(tmpdir(), "upgrade-mocks-")), "factory");
  mkdirSync(root, { recursive: true });
  writeFileSync(
    join(root, "factory.json"),
    JSON.stringify({ name: "Acme", prototype }),
  );
  return root;
}

test("the migration is part of 0.16.8", () => {
  assert.ok(
    MIGRATIONS.some(
      (m) => m.version === "0.16.8" && m.run === prototypeBackendSaid,
    ),
  );
});

test("a start is left a line on the real backend", () => {
  const { done, left } = prototypeBackendSaid({
    root: rootWith({ start: "npm run proto" }),
  });
  assert.deepEqual(done, []);
  assert.equal(left.length, 1);
  assert.match(left[0] ?? "", /FACTORY_BACKEND_URL/);
});

test("a start that uses the mocks, or no prototype setup, hears nothing", () => {
  const quiet = { done: [], left: [] };
  const start = "BACKEND_URL=$FACTORY_MOCKS_URL npm run proto";
  assert.deepEqual(prototypeBackendSaid({ root: rootWith({ start }) }), quiet);
  assert.deepEqual(prototypeBackendSaid({ root: rootWith() }), quiet);
});
