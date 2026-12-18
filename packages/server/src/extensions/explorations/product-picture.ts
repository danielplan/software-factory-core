// What the kobold knows about the product before its first answer, made
// fresh for each exploration: the products, what each is for and who uses
// it, and the pages the factory keeps in docs/ (the kobold reads the one
// that matches). For the prototype maker, a map of a product's code: its
// screens and its shared pieces, so it opens only the files it needs.

import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { findProducts, type Product } from "@software-factory/core";

import { CODE, filesIn, firstComment, TESTS } from "./code-files.ts";
import { componentWords } from "./component-words.ts";
import { designWords } from "./design-words.ts";

const MOST_PAGES = 40;
const MOST_FILES = 250;
// Files that are screens, in the usual frameworks' words.
const SCREEN =
  /(^|\/)(routes|pages|app|screens|views)\/.*\.(tsx|jsx|svelte|vue|ts)$/;

export function productPicture(root: string, project: string): string {
  const { products } = findProducts(root);
  const lines = ["## The product"];
  for (const product of products) {
    lines.push(
      `- **${product.name}** (${relative(project, product.folder) || "."}): ${product.about || "no description yet"}`,
    );
    for (const user of product.users)
      lines.push(`  - ${user.who}: ${user.does}`);
  }
  if (products.length === 0) lines.push("- No product is described yet.");
  const pages = docsPages(project);
  if (pages.length > 0)
    lines.push(
      "",
      "## The pages the factory keeps",
      ...pages.map((p) => `- ${p}`),
    );
  return lines.join("\n");
}

// What Doodle knows of the product at each turn: its picture and how it
// looks (its design pages and tokens, design-words.ts).
export function doodleSeesProduct(root: string, project: string): string {
  return [
    productPicture(root, project),
    designWords(root, project),
    componentWords(root, project),
  ]
    .filter(Boolean)
    .join("\n\n");
}

// docs/ pages, with their first heading.
function docsPages(project: string): string[] {
  const docs = join(project, "docs");
  if (!existsSync(docs)) return [];
  return filesIn(docs)
    .filter((file) => file.endsWith(".md"))
    .slice(0, MOST_PAGES)
    .map((file) => {
      const heading = readFileSync(join(docs, file), "utf8")
        .split("\n")
        .find((line) => line.startsWith("# "));
      const path = `docs/${file}`;
      return heading ? `${path}: ${heading.slice(2).trim()}` : path;
    });
}

// The product's code files, each with what its first comment says it is
// for, so the maker opens only the files it needs. Screens first, in the
// usual frameworks' words, then the rest by folder.
export function codeMap(product: Pick<Product, "name" | "folder">): string {
  if (!existsSync(product.folder)) return "";
  const files = filesIn(product.folder).filter(
    (file) => CODE.test(file) && !TESTS.test(file),
  );
  if (files.length === 0) return "";
  const screens = files.filter((file) => SCREEN.test(file));
  const rest = files.filter((file) => !SCREEN.test(file));
  const line = (file: string) => {
    const about = firstComment(join(product.folder, file));
    return about ? `- ${file}: ${about}` : `- ${file}`;
  };
  const listed = [...screens, ...rest].slice(0, MOST_FILES);
  return [
    `## A map of ${product.name}`,
    "Its code files, with what each says it is for:",
    ...listed.map(line),
    ...(files.length > listed.length
      ? [`- and ${String(files.length - listed.length)} more`]
      : []),
  ].join("\n");
}

// The maps of the products a prototype is in (`only`), else of every
// product, for the prototype maker's prompt; with the project, the pages
// the factory keeps first, and how the product looks (its design pages and
// tokens, design-words.ts), so the maker reads them before it builds.
export function codeMaps(
  root: string,
  project?: string,
  only: Product[] = [],
): string {
  const pages = project ? docsPages(project) : [];
  const docs =
    pages.length > 0
      ? [
          "## The pages the factory keeps",
          "Read the one on how the product looks (its design system, its look, its pieces) and those about what you change, before you build:",
          ...pages.map((p) => `- ${p}`),
        ].join("\n")
      : "";
  const looks = project ? designWords(root, project) : "";
  const products = only.length > 0 ? only : findProducts(root).products;
  const maps = products.map(codeMap).filter(Boolean);
  return [looks, docs, ...maps].filter(Boolean).join("\n\n");
}
