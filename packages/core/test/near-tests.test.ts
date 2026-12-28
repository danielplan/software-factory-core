import assert from "node:assert/strict";
import { test } from "node:test";

import { nearTests } from "../src/index.ts";

// The tests near a change: the ones that import it, and the changed ones.

const PROJECT: Record<string, string> = {
  "package.json": `{ "name": "shop" }`,
  "packages/core/package.json": `{ "name": "@shop/core", "exports": { ".": "./src/index.ts" } }`,
  "packages/core/src/index.ts": `export { price } from "./price.ts";
export * from "./stock.ts";`,
  "packages/core/src/price.ts": `export const price = 1;`,
  "packages/core/src/stock.ts": `export function stock() {}`,
  "packages/core/test/price.test.ts": `import { price } from "../src/price.ts";`,
  "packages/core/test/index.test.ts": `import { stock } from "../src/index.ts";
stock();`,
  "packages/web/test/order.test.ts": `import { price } from "@shop/core";
price;`,
  "packages/web/tsconfig.json": `{ // shortcuts
    "compilerOptions": { "paths": { "@/*": ["./src/*"], } } }`,
  "packages/web/src/cart.ts": `export const cart = 1;`,
  "packages/web/src/page.ts": `import { cart } from "@/cart";`,
  "packages/web/test/page.test.ts": `import "../src/page.js";`,
  "packages/web/test/types.test.ts": `import type { Cart } from "../src/cart.ts";`,
};

const near = (changed: string[], more: Record<string, string> = {}) => {
  const files = { ...PROJECT, ...more };
  return nearTests(
    { files: Object.keys(files), read: (file) => files[file] ?? "" },
    changed,
  );
};

test("the tests that import a changed file, through an index file only for what they use", () => {
  assert.deepEqual(near(["packages/core/src/price.ts"]), [
    "packages/core/test/price.test.ts",
    "packages/web/test/order.test.ts",
  ]);
  assert.deepEqual(near(["packages/core/src/stock.ts"]), [
    "packages/core/test/index.test.ts",
  ]);
});

test("a changed index file alone picks nothing; a changed test is picked", () => {
  assert.deepEqual(near(["packages/core/src/index.ts"]), []);
  assert.deepEqual(near(["packages/web/test/types.test.ts"]), [
    "packages/web/test/types.test.ts",
  ]);
});

test("when no test imports a file, those one import further, a shortcut followed, a type-only import not", () => {
  assert.deepEqual(near(["packages/web/src/cart.ts"]), [
    "packages/web/test/page.test.ts",
  ]);
  assert.deepEqual(near(["README.md"]), []);
});

test("what a file with code of its own passes on is followed too", () => {
  const more = {
    "packages/core/src/index.ts": `export * from "./parts.ts";`,
    "packages/core/src/parts.ts": `export { money } from "./money.ts";
export function parts() {}`,
    "packages/core/src/money.ts": `const money = 1;
export { money };`,
    "packages/core/test/money.test.ts": `import { money } from "../src/index.ts";
money;`,
  };
  assert.deepEqual(near(["packages/core/src/money.ts"], more), [
    "packages/core/test/money.test.ts",
  ]);
});

test("a deleted file is passed over, not read", () => {
  const found = nearTests(
    {
      files: Object.keys(PROJECT),
      read: (file) => {
        const text = PROJECT[file];
        assert.ok(text !== undefined, `read a file that is gone: ${file}`);
        return text;
      },
    },
    ["packages/web/src/gone.ts", "packages/core/src/price.ts"],
  );
  assert.deepEqual(found, [
    "packages/core/test/price.test.ts",
    "packages/web/test/order.test.ts",
  ]);
});
