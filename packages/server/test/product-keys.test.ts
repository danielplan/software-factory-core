import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  type Product,
  productSchema,
  readProduct,
} from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { keepEnvOutOfGit, keysOf, saveKey } from "../src/product-keys.ts";

const google = {
  key: "GOOGLE_CLIENT_SECRET",
  name: "Google sign-in: client secret",
  why: "Lets people sign in with their Google account.",
  steps: ["Open Google Cloud's Credentials page.", "Copy the client secret."],
  link: "https://console.cloud.google.com/apis/credentials",
  card: 12,
};

// A product in a folder of its own, asking for the Google key.
function productIn(folder: string): Product {
  return {
    ...productSchema.parse({
      id: "shop",
      name: "Shop",
      kind: "react-web-app",
      setup: [google],
    }),
    folder,
    home: folder,
  };
}

test("a product.json names the keys its product needs; none by default", () => {
  const folder = mkdtempSync(join(tmpdir(), "keys-"));
  writeFileSync(
    join(folder, "product.json"),
    JSON.stringify({ id: "shop", name: "Shop", kind: "react-web-app" }),
  );
  const plain = readProduct(join(folder, "product.json"));
  assert.ok("product" in plain);
  assert.deepEqual(plain.product.setup, []);
  assert.deepEqual(keysOf(plain.product), []);
  writeFileSync(
    join(folder, "product.json"),
    JSON.stringify({
      id: "shop",
      name: "Shop",
      kind: "react-web-app",
      setup: [{ ...google, key: "lower", steps: [] }],
    }),
  );
  const wrong = readProduct(join(folder, "product.json"));
  assert.ok("problem" in wrong);
  assert.match(wrong.problem, /capitals/);
});

test("a saved key is kept in the product's .env, out of git, and shows only as set", () => {
  const folder = mkdtempSync(join(tmpdir(), "keys-"));
  const shop = productIn(folder);
  assert.equal(keysOf(shop)[0]?.set, false);
  writeFileSync(join(folder, ".env"), "# mine\nPORT=3000\n");
  assert.deepEqual(saveKey(shop, "GOOGLE_CLIENT_SECRET", "  abc-123  "), {
    saved: true,
  });
  assert.equal(
    readFileSync(join(folder, ".env"), "utf8"),
    "# mine\nPORT=3000\nGOOGLE_CLIENT_SECRET=abc-123\n",
  );
  assert.equal(readFileSync(join(folder, ".gitignore"), "utf8"), ".env\n");
  const [shown] = keysOf(shop);
  assert.equal(shown?.set, true);
  assert.ok(!JSON.stringify(shown).includes("abc-123"));
});

test("only a key the product asks for, pasted cleanly, is saved", () => {
  const folder = mkdtempSync(join(tmpdir(), "keys-"));
  const shop = productIn(folder);
  assert.deepEqual(saveKey(shop, "OTHER", "x"), {
    problem: "Shop does not ask for OTHER.",
  });
  assert.deepEqual(saveKey(shop, "GOOGLE_CLIENT_SECRET", "   "), {
    problem: "Paste the key first.",
  });
  assert.ok(
    "problem" in saveKey(shop, "GOOGLE_CLIENT_SECRET", 'secret "with" quotes'),
  );
  assert.equal(existsSync(join(folder, ".env")), false);
});

test("the .gitignore is left alone where git ignores .env already", () => {
  const project = mkdtempSync(join(tmpdir(), "keys-"));
  execFileSync(GIT, ["init", "-q", project]);
  writeFileSync(join(project, ".gitignore"), "node_modules\n.env\n");
  const folder = join(project, "shop");
  mkdirSync(folder);
  assert.equal(keepEnvOutOfGit(folder), false);
  assert.equal(existsSync(join(folder, ".gitignore")), false);
  const other = mkdtempSync(join(tmpdir(), "keys-"));
  writeFileSync(join(other, ".gitignore"), "dist");
  assert.equal(keepEnvOutOfGit(other), true);
  assert.equal(readFileSync(join(other, ".gitignore"), "utf8"), "dist\n.env\n");
  assert.equal(keepEnvOutOfGit(other), false);
});
