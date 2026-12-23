import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { allKits } from "@software-factory/kits";

import { makeEnvironment } from "../src/app/environment/make.ts";
import { ACME } from "./kobble-factory.ts";

// The environment is Kobble's demo (examples/acme) made whole: each of its
// products is its kit's starter with the few files that are the demo's own
// (checkEnvironment says which, environment-check.test.ts).

const environment = () => join(mkdtempSync(join(tmpdir(), "env-")), "acme");

test("each product of the demo is made whole from its kit's starter", () => {
  const into = environment();
  const products = makeEnvironment(ACME, into);
  assert.deepEqual(
    products.map((product) => product.id).sort((a, b) => a.localeCompare(b)),
    ["orders", "shop"],
  );
  for (const product of products) {
    const kit = allKits.find((candidate) => candidate.kind === product.kind);
    assert.ok(kit?.detect(product.folder), `${product.id}: its kit knows it`);
    const named = JSON.parse(
      readFileSync(join(product.folder, "package.json"), "utf8"),
    ) as { name: string };
    assert.equal(named.name, product.id);
    for (const file of [".gitignore", "README.md", "src"])
      assert.ok(
        existsSync(join(product.folder, file)),
        `${product.id}: ${file}`,
      );
  }
});

test("the shop's own theme writes its fonts in quote marks, double and single", () => {
  const into = environment();
  makeEnvironment(ACME, into);
  const theme = readFileSync(join(into, "shop", "src", "theme.css"), "utf8");
  assert.match(theme, /--font-body: "Inter Variable"/);
  assert.match(theme, /--font-display: ["']Fraunces["']/);
});
