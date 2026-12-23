import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { verifyHere } from "../src/verify-command.ts";
import { factoryWithProducts, kit, said } from "./products-stage.ts";

// The push hook and `software-factory verify` run a product's command for a
// change in a folder it also checks (`alsoChecks`): a shared package no
// product holds still gets checked.

test("verify runs a product's command for a file in a folder it also checks", () => {
  const { project, app } = factoryWithProducts();
  const file = join(app, "product.json");
  const product = JSON.parse(readFileSync(file, "utf8")) as object;
  writeFileSync(file, JSON.stringify({ ...product, alsoChecks: ["shared"] }));
  const run = (files: string[]) =>
    said((out, shell) => verifyHere(project, files, [kit], out, shell));
  assert.deepEqual(run(["shared/words.ts"]).ran, ["app: npm run verify"]);
  // Once, with a file in the product too.
  assert.deepEqual(run(["shared/words.ts", "app/page.ts"]).ran, [
    "app: npm run verify",
  ]);
  // Not a folder that only starts with the same letters.
  assert.deepEqual(run(["shared-notes/a.md"]).ran, []);
});
