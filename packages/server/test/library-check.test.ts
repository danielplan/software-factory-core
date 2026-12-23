import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { allKits } from "@software-factory/kits";

import { makeEnvironment } from "../src/app/environment/make.ts";
import { libraryReport } from "../src/extensions/factory/builder/check-reports.ts";
import { topCommand } from "../src/top-commands.ts";
import { git, inGit } from "./git-project.ts";

// Before a pull request, each product the branch touched uses only the
// libraries its kit's table and its blueprint name; and an agent reads its
// product's kit rules with `software-factory rules <product>`.

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");
const AVAILABLE = { kits: allKits, extensions: [] };

function acmeCopy(): string {
  const copy = mkdtempSync(join(tmpdir(), "acme-"));
  // The environment: the products as their kits' starters make them.
  makeEnvironment(ACME, copy);
  return copy;
}

test("a touched product with a library no table names fails, with what to do", async () => {
  const copy = acmeCopy();
  assert.equal(await libraryReport(copy, AVAILABLE, ["shop/src/app.tsx"]), "");
  addPackage(copy, "home-made-i18n");
  const report = await libraryReport(copy, AVAILABLE, ["shop/package.json"]);
  assert.match(report, /Shop: libraries no table names/);
  assert.match(report, /`home-made-i18n`/);
  assert.match(report, /## Libraries/);
  assert.match(report, /exact name in the Library column, in backticks/);
  assert.equal(
    await libraryReport(copy, AVAILABLE, ["orders/src/main.ts"]),
    "",
  );
});

test("a library the product already had in the base branch is not the card's to settle", async () => {
  const project = join(mkdtempSync(join(tmpdir(), "libraries-")), "acme");
  makeEnvironment(ACME, project);
  addPackage(project, "old-unnamed");
  inGit(project);
  git(project, "switch", "--quiet", "-c", "factory/issue-7");
  const touched = ["shop/package.json"];
  assert.equal(await libraryReport(project, AVAILABLE, touched, "main"), "");
  addPackage(project, "home-made-i18n");
  const report = await libraryReport(project, AVAILABLE, touched, "main");
  assert.match(report, /`home-made-i18n`/);
  assert.doesNotMatch(report, /old-unnamed/);
});

function addPackage(copy: string, name: string) {
  const file = join(copy, "shop", "package.json");
  const json = JSON.parse(readFileSync(file, "utf8")) as {
    dependencies: Record<string, string>;
  };
  json.dependencies[name] = "1.0.0";
  writeFileSync(file, JSON.stringify(json));
}

async function said(args: string[], from: string) {
  const lines: string[] = [];
  const code = await topCommand(args, from, (line) => lines.push(line));
  return { code, said: lines.join("\n") };
}

test("rules prints a product's kit rules, with its libraries table", async () => {
  const listed = await said(["rules"], ACME);
  assert.equal(listed.code, 0);
  assert.match(
    listed.said,
    /shop: react-web-app \(npx software-factory rules shop\)/,
  );
  const shop = await said(["rules", "shop"], ACME);
  assert.equal(shop.code, 0);
  assert.match(shop.said, /## The libraries/);
  assert.match(shop.said, /`react-i18next`/);
  assert.match(shop.said, /# React web app lessons/);
  const missing = await said(["rules", "nope"], ACME);
  assert.equal(missing.code, 1);
  assert.match(missing.said, /no product “nope”/);
});
