import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { CORE_VERSION } from "@software-factory/core";

import {
  changesOwnSource,
  kobbleAround,
  runsAnOldKobble,
} from "../src/updates/running-kobble.ts";

const made: string[] = [];
after(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

// A project with Kobble installed at a version, and the folder where the
// server's code is inside it.
function installed(version: string): string {
  const project = mkdtempSync(join(tmpdir(), "running-kobble-"));
  made.push(project);
  const kobble = join(project, "node_modules", "software-factory");
  const code = join(
    kobble,
    "node_modules",
    "@software-factory",
    "server",
    "src",
    "updates",
  );
  mkdirSync(code, { recursive: true });
  writeFileSync(
    join(kobble, "package.json"),
    JSON.stringify({ name: "software-factory", version }),
  );
  writeFileSync(
    join(kobble, "node_modules", "@software-factory", "server", "package.json"),
    JSON.stringify({ name: "@software-factory/server", version: "0.1.0" }),
  );
  return code;
}

test("the Kobble on disk around the server's code is read from its package", () => {
  assert.equal(kobbleAround(installed("9.9.9")), "9.9.9");
});

test("a factory whose Kobble on disk changed under it runs an old Kobble", () => {
  assert.equal(runsAnOldKobble(installed("9.9.9")), true);
  assert.equal(runsAnOldKobble(installed(CORE_VERSION)), false);
});

test("run from Kobble's own repository there is no Kobble package around it", () => {
  assert.equal(kobbleAround(import.meta.dirname), null);
  assert.equal(runsAnOldKobble(), false);
});

test("an update changes the own source only for a factory running from inside it", () => {
  const changed = ["packages/server/src/app.ts"];
  const inRepo = "/work/kobble/packages/server/src/updates";
  assert.equal(changesOwnSource("/work/kobble", changed, inRepo), true);
  assert.equal(changesOwnSource("/work/kobble", ["docs/a.md"], inRepo), false);
  const installedCode = "/work/shop/node_modules/software-factory/x";
  assert.equal(changesOwnSource("/work/shop", changed, installedCode), false);
});
