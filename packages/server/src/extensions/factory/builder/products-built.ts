// What a step is told about how its copy's products are built: each one's kit,
// its page given whole and its other pages written beside the step's own, and
// where the product's list of what must always work is, or that it has none
// yet. A kit's first file is its page, so a kit an app brings with a plain
// list of files works the same.

import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";

import {
  type Available,
  FACTORY_FOLDER,
  findProducts,
  type Kit,
  type Product,
} from "@software-factory/core";
import { blueprintPagesOf } from "@software-factory/kits";

import type { GuideFile } from "../../../skill-folder.ts";

const MUST_WORK = "## What must always work";

export type ProductsBuilt = {
  // The section of the first message; "" without a factory or products.
  fact: string;
  // The kits' other pages, to write beside the step's own.
  beside: GuideFile[];
};

// into: the folder the step's pages are written to.
export function productsBuilt(
  copy: string,
  available: Available,
  into: string,
): ProductsBuilt {
  // Every product described, also one whose kit the company does not list.
  const { products } = findProducts(join(copy, FACTORY_FOLDER));
  if (products.length === 0) return { fact: "", beside: [] };
  const kitOf = (product: Product) =>
    available.kits.find((kit) => kit.kind === product.kind);
  const kits = new Set(products.map(kitOf).filter((kit) => kit !== undefined));
  const beside = new Map<string, GuideFile>();
  const pages = [...kits].map((kit) => kitSection(kit, into, beside));
  const lines = products.map((product) =>
    productLine(copy, product, kitOf(product)),
  );
  const fact = [
    "## How your products are built",
    "A product's `BLUEPRINT.md`, and the team's conventions in `docs/built/conventions/`, win over its kit.",
    lines.join("\n"),
    ...pages,
  ];
  return {
    fact: fact.filter(Boolean).join("\n\n"),
    beside: [...beside.values()],
  };
}

function productLine(copy: string, product: Product, kit?: Kit): string {
  const named = (file: string) => `\`${relative(copy, file)}\``;
  // The list may sit on a page BLUEPRINT.md links to.
  const page = blueprintPagesOf(product.folder).find(({ text }) =>
    text.split("\n").some((line) => line.trim() === MUST_WORK),
  );
  const list = page
    ? `What must always work is listed in ${named(page.file)}.`
    : `${named(join(product.folder, "BLUEPRINT.md"))} has no "What must always work" list yet.`;
  const built = kit && kit.rules.length > 0 ? kit.name : "no kit";
  return `- **${product.name}** (\`${product.id}\`), ${built}. ${list}`;
}

// The kit's page, under the message's own headings, and where its other pages
// are; "" for a kit without any.
function kitSection(
  kit: Kit,
  into: string,
  beside: Map<string, GuideFile>,
): string {
  const [page, ...others] = kit.rules.filter((file) => existsSync(file));
  if (!page) return "";
  const where = others.map((file) => {
    const name = `kits/${basename(dirname(file))}/${basename(file)}`;
    beside.set(name, { name, own: false, text: readFileSync(file, "utf8") });
    return `\`${join(into, name)}\``;
  });
  const text = readFileSync(page, "utf8").trim().replace(/^#/gm, "###");
  return where.length === 0
    ? text
    : `${text}\n\nKnown traps and what every product shares, to open when needed: ${where.join(", ")}.`;
}
