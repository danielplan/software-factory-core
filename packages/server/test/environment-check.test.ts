import assert from "node:assert/strict";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { checkEnvironment } from "../src/environment/check.ts";
import { ACME } from "./kobble-factory.ts";

// Verify fails when the environment is broken: the check is run on Kobble's
// own (examples/acme), and again on copies broken on purpose, each in the
// way a change would break it.

const copy = () => {
  const folder = join(mkdtempSync(join(tmpdir(), "env-broken-")), "acme");
  cpSync(ACME, folder, { recursive: true });
  return folder;
};

test("Acme is a whole environment", () => {
  assert.deepEqual(checkEnvironment(ACME), []);
});

test("a product copied from its kit instead of following it fails", () => {
  const folder = copy();
  writeFileSync(join(folder, "shop", "package.json"), '{ "name": "shop" }');
  assert.match(
    checkEnvironment(folder).join("\n"),
    /shop\/package\.json copies a file of its kit's starter/,
  );
});

test("a theme that lacks what its kit's theme has fails", () => {
  const folder = copy();
  writeFileSync(
    join(folder, "shop", "src", "theme.css"),
    ':root { --font-body: "Inter Variable", sans-serif; }',
  );
  assert.match(
    checkEnvironment(folder).join("\n"),
    /shop\/src\/theme\.css lacks --background/,
  );
});

test("a record that does not hold, a stage with no card, and a lost prototype setup fail", () => {
  const folder = copy();
  writeFileSync(
    join(folder, "factory", "kobble", "signals", "S-0002.json"),
    "{ not json",
  );
  rmSync(join(folder, "factory", "kobble", "cards", "53.json"));
  rmSync(join(folder, "factory", "kobble", "cards", "52.json"));
  rmSync(join(folder, "factory", "kobble", "cards", "51.json"));
  rmSync(join(folder, "factory", "kobble", "cards", "50.json"));
  writeFileSync(
    join(folder, "factory", "factory.json"),
    JSON.stringify({
      name: "Acme",
      about: "x",
      tracker: "none",
      kits: [],
      extensions: [],
      products: ["orders", "shop"],
    }),
  );
  const problems = checkEnvironment(folder).join("\n");
  assert.match(problems, /S-0002\.json cannot be read/);
  assert.match(problems, /no card in backlog/);
  assert.match(problems, /no prototype start command/);
});
