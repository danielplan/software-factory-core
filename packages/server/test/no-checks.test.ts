import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { defineKit } from "@software-factory/core";

import {
  checksAgain,
  checksFor,
} from "../src/extensions/factory/builder/checks.ts";
import { uncheckedReason } from "../src/extensions/factory/builder/no-checks.ts";

// When nothing checks the changed code, the factory says so (a card never
// says "every check passes" for no check), and a product can name the
// shared folders whose change its checks cover.

const kit = defineKit({
  id: "plain-kit",
  name: "Plain kit",
  about: "A made-up kind of product with no usual commands.",
  kind: "plain",
  commands: {},
});
const available = { extensions: [], kits: [kit] };

// A project with a server (a verify command, and a shared folder it also
// checks), a page with no command, and a shared folder.
function project(): string {
  const folder = mkdtempSync(join(tmpdir(), "no-checks-"));
  mkdirSync(join(folder, "factory"));
  writeFileSync(
    join(folder, "factory", "factory.json"),
    JSON.stringify({
      name: "Shop",
      kits: ["plain-kit"],
      extensions: [],
      products: ["server", "page"],
    }),
  );
  const product = (id: string, name: string, more: object) => {
    mkdirSync(join(folder, id));
    writeFileSync(
      join(folder, id, "product.json"),
      JSON.stringify({ id, name, kind: "plain", about: "A.", ...more }),
    );
    writeFileSync(join(folder, id, "BLUEPRINT.md"), `# ${name}\n`);
  };
  product("server", "Shop's server", {
    commands: { verify: "npm test" },
    alsoChecks: ["shared"],
  });
  product("page", "Shop's page", {});
  return folder;
}

test("a change in a folder the product also checks runs its checks", () => {
  const folder = project();
  for (const file of ["server/api.ts", "shared/words.ts"]) {
    const checks = checksFor(folder, available, [file]);
    assert.deepEqual(
      checks.map((check) => [check.name, check.command]),
      [["Shop's server", "npm test"]],
      file,
    );
    assert.equal(uncheckedReason(folder, available, [file]), null);
  }
  // A folder that merely starts with the same letters is not the shared one.
  assert.deepEqual(checksFor(folder, available, ["shared-notes/a.md"]), []);
});

test("a product with no verify command is said to have none, by its name", () => {
  const folder = project();
  assert.deepEqual(checksFor(folder, available, ["page/main.ts"]), []);
  assert.equal(
    uncheckedReason(folder, available, ["page/main.ts"]),
    "Shop's page has no verify command",
  );
  // Another product's checks running means a check ran.
  assert.equal(
    uncheckedReason(folder, available, ["page/main.ts", "server/api.ts"]),
    null,
  );
});

test("a change in no product is said to be in none", () => {
  const folder = project();
  assert.equal(
    uncheckedReason(folder, available, ["notes/today.md"]),
    "the changed files are in no product",
  );
});

test("two products without a command are named together", () => {
  const folder = project();
  writeFileSync(
    join(folder, "server", "product.json"),
    JSON.stringify({
      id: "server",
      name: "Shop's server",
      kind: "plain",
      about: "A.",
    }),
  );
  assert.equal(
    uncheckedReason(folder, available, ["page/main.ts", "server/api.ts"]),
    "Shop's server and Shop's page have no verify command",
  );
});

test("a factory that cannot be read has no checks said, and why", () => {
  const folder = mkdtempSync(join(tmpdir(), "no-checks-bare-"));
  assert.equal(
    uncheckedReason(folder, available, ["a.ts"]),
    "the factory's files cannot be read here",
  );
});

test("a fix in a shared folder runs a check that passed again", () => {
  const folder = project();
  const checks = checksFor(folder, available, ["server/api.ts"]);
  assert.deepEqual(
    checksAgain(folder, checks, [], ["shared/words.ts"]),
    checks,
  );
  assert.deepEqual(checksAgain(folder, checks, [], ["page/main.ts"]), []);
});
