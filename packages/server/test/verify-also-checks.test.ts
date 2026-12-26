import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import {
  checksAgain,
  checksFor,
} from "../src/extensions/factory/builder/checks.ts";
import { uncheckedReason } from "../src/extensions/factory/builder/no-checks.ts";
import { verifyHere } from "../src/verify-command.ts";
import { factoryWithProducts, kit, said } from "./products-stage.ts";

// The push hook and `software-factory verify` run a product's command for a
// change in a folder it also checks (`alsoChecks`): a shared package no
// product holds still gets checked. The factory's builder reads it the same.

function alsoChecking(folders: string[]) {
  const { project, app } = factoryWithProducts();
  const file = join(app, "product.json");
  const product = JSON.parse(readFileSync(file, "utf8")) as object;
  writeFileSync(file, JSON.stringify({ ...product, alsoChecks: folders }));
  // The builder checks only the products whose kit the company uses.
  const companyFile = join(project, "factory", "factory.json");
  const company = JSON.parse(readFileSync(companyFile, "utf8")) as object;
  writeFileSync(companyFile, JSON.stringify({ ...company, kits: [kit.id] }));
  return project;
}

test("verify runs a product's command for a file in a folder it also checks", async () => {
  const project = alsoChecking(["shared"]);
  const run = (files: string[]) =>
    said((out, shell) => verifyHere(project, files, [kit], out, shell));
  assert.deepEqual((await run(["shared/words.ts"])).ran, [
    "app: npm run verify",
  ]);
  // Once, with a file in the product too.
  assert.deepEqual((await run(["shared/words.ts", "app/page.ts"])).ran, [
    "app: npm run verify",
  ]);
  // Not a folder that only starts with the same letters.
  assert.deepEqual((await run(["shared-notes/a.md"])).ran, []);
});

test("the builder checks a product for a change in what it also checks", () => {
  const project = alsoChecking(["shared", "package.json"]);
  const available = { kits: [kit], extensions: [] };
  const checks = (file: string) => checksFor(project, available, [file]);
  for (const file of ["shared/words.ts", "package.json"]) {
    assert.deepEqual(
      checks(file).map((check) => check.name),
      ["app"],
    );
    assert.equal(uncheckedReason(project, available, [file]), null);
  }
  assert.deepEqual(checks("shared-notes/a.md"), []);
  // A fix in a shared folder after a red round runs the passed check again.
  const all = checks("shared/words.ts");
  assert.deepEqual(checksAgain(project, all, [], ["shared/words.ts"]), all);
});
