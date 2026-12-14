import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { findProducts } from "@software-factory/core";
import { allKits } from "@software-factory/kits";

import {
  makeEnvironment,
  shadowedStarterFiles,
} from "../src/environment/make.ts";
import { ACME } from "./kobble-factory.ts";

// The environment is Kobble's demo (examples/acme) made whole: each of its
// products is its kit's starter with the few files that are the demo's own.

// The files a product of the demo may have of its own although its kit's
// starter has them too: its look, its blueprint and its made-up world. Any
// other would be a copy that drifts from the kit.
const OWN = [/^BLUEPRINT\.md$/, /^src\/theme\.css$/, /^prototype-world\//];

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

test("the demo keeps only its own files in a product, never a copy of the kit's", () => {
  const { products } = findProducts(join(ACME, "factory"));
  for (const product of products)
    for (const file of shadowedStarterFiles(product))
      assert.ok(
        OWN.some((own) => own.test(file)),
        `${product.id}/${file} is a copy of the kit's own file: take it out of the demo, or name why it is the demo's`,
      );
});

test("the shop's theme writes its fonts in quote marks, with every token of the kit's theme", () => {
  const into = environment();
  makeEnvironment(ACME, into);
  const theme = readFileSync(join(into, "shop", "src", "theme.css"), "utf8");
  assert.match(theme, /--font-body: "Inter Variable"/);
  const starter = readFileSync(
    join(
      allKits.find((kit) => kit.id === "react-web-app")?.starter ?? "",
      "src",
      "theme.css",
    ),
    "utf8",
  );
  for (const [, name] of starter.matchAll(/(--[a-z0-9-]{1,40}):/g))
    assert.ok(
      theme.includes(`${name ?? ""}:`),
      `the theme lacks ${name ?? ""}`,
    );
});
