import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { allKits } from "@software-factory/kits";

import {
  type Check,
  checksAgain,
} from "../src/extensions/factory/builder/checks.ts";

// After a red round the factory runs again only what failed (the product's
// recheck command, else its verify) and the products changed since: a fix
// never starts the whole suite over.

const COPY = "/copy";
const web: Check = {
  name: "web",
  folder: "/copy/apps/web",
  command: "npm run verify",
  recheck: "npm run recheck",
};
const api: Check = {
  name: "api",
  folder: "/copy/apps/api",
  command: "npm run verify",
};

test("a failed check runs again with its recheck command", () => {
  assert.deepEqual(checksAgain(COPY, [web, api], ["web"], []), [
    { ...web, command: "npm run recheck" },
  ]);
});

test("a failed check without a recheck command runs its verify again", () => {
  assert.deepEqual(checksAgain(COPY, [web, api], ["api"], []), [api]);
});

test("a check that passed runs again in full only when its product changed since", () => {
  assert.deepEqual(
    checksAgain(COPY, [web, api], ["web"], ["apps/api/src/upload.ts"]),
    [{ ...web, command: "npm run recheck" }, api],
  );
  assert.deepEqual(checksAgain(COPY, [web, api], [], ["docs/notes.md"]), []);
});

test("a kit finds a product's recheck script", () => {
  const folder = mkdtempSync(join(tmpdir(), "recheck-"));
  writeFileSync(
    join(folder, "package.json"),
    JSON.stringify({
      name: "web",
      devDependencies: { "@sveltejs/kit": "2.0.0" },
      scripts: { verify: "x", recheck: "y" },
    }),
  );
  const kit = allKits.find((one) => one.id === "sveltekit-app");
  assert.ok(kit);
  const found = kit.detect(folder);
  assert.equal(found?.commands.recheck, "npm run recheck");
  assert.equal(found.commands.verify, "npm run verify");
});
