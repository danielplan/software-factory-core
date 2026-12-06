// Which of the project's products a prototype is in: the ones holding a file
// the explorer named where Tinker starts (or the change names), else the
// ones its copy changed. Tinker is given only their code maps, not every
// product's, and the start command is told the first one's folder in
// FACTORY_PRODUCT, so it can start the right app before anything changed.
// It is kept beside the copy (`<copy>.product`), as the maker's session is.

import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { relative } from "node:path";

import { findProducts, type Product } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

// What separates words in the explorer's text.
const BETWEEN = /[\s,;:()`'"]+/;
// One part of a path.
const PART = /^[\w.@-]+$/;

// The paths a text names (two or more parts joined by slashes), relative
// to the project: an absolute one inside the project counts from it.
export function pathsIn(text: string, project: string): string[] {
  return text
    .split(BETWEEN)
    .map(withoutFullStop)
    .filter((word) => {
      const parts = word.replace(/^\//, "").replace(/\/$/, "").split("/");
      return parts.length > 1 && parts.every((part) => PART.test(part));
    })
    .map((path) =>
      path.startsWith(`${project}/`) ? relative(project, path) : path,
    );
}

// A word without the full stop that ends its sentence.
function withoutFullStop(word: string): string {
  let end = word.length;
  while (end > 0 && word[end - 1] === ".") end -= 1;
  return word.slice(0, end);
}

// The products holding these paths, each path counted for the product with
// the deepest folder that holds it; in the order first named.
export function productsHolding(
  project: string,
  products: Product[],
  paths: string[],
): Product[] {
  const found: Product[] = [];
  for (const path of paths) {
    const holder = products
      .map((product) => ({
        product,
        folder: relative(project, product.folder),
      }))
      .filter(({ folder }) => folder === "" || holds(folder, path))
      .sort((a, b) => b.folder.length - a.folder.length)[0]?.product;
    if (holder && !found.includes(holder)) found.push(holder);
  }
  return found;
}

function holds(folder: string, path: string): boolean {
  const clean = path.replace(/\/$/, "");
  return clean === folder || clean.startsWith(`${folder}/`);
}

// The files the copy has changed and not committed yet.
export function changedIn(folder: string): string[] {
  const answer = spawnSync(GIT, ["status", "--porcelain", "-uall"], {
    cwd: folder,
    encoding: "utf8",
  });
  if (answer.status !== 0) return [];
  return answer.stdout
    .split("\n")
    .map((line) => line.slice(3).split(" -> ").at(-1)?.trim() ?? "")
    .filter(Boolean);
}

const keptAt = (copy: string) => `${copy}.product`;

// The product folder kept for the copy (relative to the project), if any.
export function keptProduct(copy: string): string | null {
  try {
    const folder = readFileSync(keptAt(copy), "utf8").trim();
    return /^[\w./@-]*$/.test(folder) && !folder.startsWith("..")
      ? folder
      : null;
  } catch {
    return null;
  }
}

function keep(copy: string, folder: string): void {
  try {
    writeFileSync(keptAt(copy), folder);
  } catch {
    // Not kept: the start command then finds the app on its own.
  }
}

// The products a prototype is in, from the paths named (where Tinker starts,
// the change) or, when they name none, the product kept for the copy; the
// first is kept for the start command. None when nothing says it.
export function productsOfPrototype(on: {
  root: string;
  project: string;
  copy: string;
  paths: string[];
}): Product[] {
  const { products } = findProducts(on.root);
  const named = productsHolding(on.project, products, on.paths);
  const first = named[0];
  if (first) {
    keep(on.copy, relative(on.project, first.folder));
    return named;
  }
  const kept = keptProduct(on.copy);
  return kept === null
    ? []
    : productsHolding(on.project, products, [kept === "" ? "." : kept]);
}

// The one product with a screen whose name the words say ("Shop orders" for
// app-shop), when no path names it: so a new prototype shows on its
// product's screen (a phone's) from the start, not a computer's until its
// first version is made. None when no product, or more than one, is named.
export function productNamedIn<P extends Pick<Product, "id" | "name">>(
  words: string,
  products: P[],
): P | null {
  const said = new Set(
    words
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean),
  );
  const named = products.filter((product) =>
    [product.id, product.name].some((name) => {
      const word = name.toLowerCase().replace(/^app-/, "");
      return word.length > 2 && said.has(word);
    }),
  );
  return named.length === 1 ? (named[0] ?? null) : null;
}
