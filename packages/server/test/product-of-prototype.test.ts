import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { GIT } from "@software-factory/knowledge-base";

import { askFor } from "../src/extensions/explorations/making-words.ts";
import {
  changedIn,
  productNamedIn,
  keptProduct,
  pathsIn,
  productsOfPrototype,
} from "../src/extensions/explorations/product-of-prototype.ts";
import { codeMaps } from "../src/extensions/explorations/product-picture.ts";

// A project with two products, an app and its backend inside it, and the
// copy of a prototype beside it.
function project() {
  const folder = mkdtempSync(join(tmpdir(), "product-of-"));
  const write = (path: string, text: string) => {
    mkdirSync(join(folder, path, ".."), { recursive: true });
    writeFileSync(join(folder, path), text);
  };
  write(
    "factory/factory.json",
    JSON.stringify({
      name: "Co",
      about: "A test.",
      tracker: "none",
      kits: [],
      extensions: [],
      products: ["app-shop", "app-shop/backend", "app-office"],
    }),
  );
  for (const [id, name] of [
    ["app-shop", "Shop"],
    ["app-shop/backend", "Shop backend"],
    ["app-office", "Office"],
  ] as const) {
    write(
      `${id}/product.json`,
      JSON.stringify({ id: id.replace("/", "-"), name, kind: "web-app" }),
    );
    write(`${id}/src/app/page.tsx`, `// ${name}'s first page.\nexport {};`);
  }
  const copy = mkdtempSync(join(tmpdir(), "copy-"));
  return { folder, root: join(folder, "factory"), copy };
}

test("paths named in the explorer's words, absolute ones from the project", () => {
  assert.deepEqual(
    pathsIn(
      "Shop's Home. Files: app-shop/src/home/grid.tsx (the cells), /work/co/app-office/src/x.ts; and 3/4 of it",
      "/work/co",
    ),
    ["app-shop/src/home/grid.tsx", "app-office/src/x.ts", "3/4"],
  );
});

test("the prototype is in the product holding the files named, the deepest one, and that is kept for its start", () => {
  const { folder, root, copy } = project();
  const found = productsOfPrototype({
    root,
    project: folder,
    copy,
    paths: ["app-shop/backend/src/readings.ts", "app-shop/src/app/page.tsx"],
  });
  assert.deepEqual(
    found.map((one) => one.name),
    ["Shop backend", "Shop"],
  );
  assert.equal(keptProduct(copy), "app-shop/backend");
  // Later, with nothing named, the kept one counts.
  const again = productsOfPrototype({ root, project: folder, copy, paths: [] });
  assert.deepEqual(
    again.map((one) => one.name),
    ["Shop backend"],
  );
});

test("nothing named and nothing kept: no product, so every map is given", () => {
  const { folder, root, copy } = project();
  const found = productsOfPrototype({
    root,
    project: folder,
    copy,
    paths: ["README.md", "somewhere/else.ts"],
  });
  assert.deepEqual(found, []);
  assert.equal(existsSync(`${copy}.product`), false);
  const maps = codeMaps(root, folder, found);
  assert.match(maps, /## A map of Shop\n/);
  assert.match(maps, /## A map of Office/);
});

test("the maker gets the maps of only the products the prototype is in", () => {
  const { folder, root, copy } = project();
  const found = productsOfPrototype({
    root,
    project: folder,
    copy,
    paths: ["app-office/src/app/page.tsx"],
  });
  const maps = codeMaps(root, folder, found);
  assert.match(maps, /## A map of Office/);
  assert.doesNotMatch(maps, /## A map of Shop/);
});

test("what a copy changed and has not committed yet", () => {
  const folder = mkdtempSync(join(tmpdir(), "changed-"));
  const git = (...args: string[]) =>
    execFileSync(GIT, ["-C", folder, ...args], { stdio: "ignore" });
  git("init", "--quiet");
  mkdirSync(join(folder, "app-shop", "src"), { recursive: true });
  writeFileSync(join(folder, "app-shop", "src", "home.tsx"), "x");
  assert.deepEqual(changedIn(folder), ["app-shop/src/home.tsx"]);
  assert.deepEqual(changedIn(join(tmpdir(), "not-a-copy-at-all")), []);
});

test("a change in the maker's own conversation is only the change, no maps or idea again", () => {
  const exploration = {
    id: "X-1",
    title: "Readings",
    idea: "Old readings look fresh",
  } as never;
  const made = {
    key: "A",
    name: "Marked old",
    difference: "Greyed",
    branch: "proto/X-1-a",
  } as never;
  const board = { things: [], links: [] } as never;
  const more = {
    change: "the line says since when",
    maps: "## A map of Shop",
  };
  const continued = askFor(exploration, board, made, {
    ...more,
    continued: true,
  });
  assert.match(continued, /^Change prototype A .*since when/);
  assert.doesNotMatch(continued, /A map of Shop|The idea, in|This prototype:/);
  const fresh = askFor(exploration, board, made, more);
  assert.match(fresh, /A map of Shop/);
  assert.match(fresh, /The idea, in the team's words: Old readings look fresh/);
  // A new prototype always gets everything.
  assert.match(
    askFor(exploration, board, made, {
      change: undefined,
      maps: "## A map of Shop",
      continued: true,
    }),
    /A map of Shop/,
  );
  // What the change needs goes into the demo, when the project keeps one.
  assert.doesNotMatch(fresh, /starts from the demo/);
  assert.match(
    askFor(exploration, board, made, { ...more, demo: "examples/acme" }),
    /starts from the demo kept in `examples\/acme`/,
  );
});

test("the one product with a screen the words name, for a new prototype's screen", () => {
  const products = [
    { id: "app-shop", name: "app-shop" },
    { id: "app-staff", name: "app-staff" },
    { id: "app-desk", name: "Desk" },
  ];
  assert.equal(
    productNamedIn("Shop dashboard: what it shows first", products)?.id,
    "app-shop",
  );
  assert.equal(productNamedIn("Home for the staff", products)?.id, "app-staff");
  // Two named, or none: it cannot tell.
  assert.equal(productNamedIn("Shop and staff both", products), null);
  assert.equal(productNamedIn("A shopping list", products), null);
});
