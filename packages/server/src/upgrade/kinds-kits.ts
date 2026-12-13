// 0.2.0: a product described as other code that a kit now recognises becomes
// that kit's kind, and the company's kits follow its products.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { findProducts, type Kit, saveCompany } from "@software-factory/core";

import { companyOf } from "./company-of.ts";

// A product described as other code that a kit now recognises becomes that
// kit's kind; the company's kits follow its products.
export function kindsKitsNowKnow({
  root,
  kits,
}: {
  root: string;
  kits: Kit[];
}): { done: string[]; left: string[] } {
  const done: string[] = [];
  const left: string[] = [];
  const specific = kits.filter((kit) => !kit.fallback);
  for (const product of findProducts(root).products) {
    if (product.kind !== "other-code") continue;
    const kit = specific.find((one) => one.detect(product.folder) !== null);
    if (!kit) continue;
    const file = join(root, "products", product.id, "product.json");
    const data = JSON.parse(readFileSync(file, "utf8")) as Record<
      string,
      unknown
    >;
    writeFileSync(
      file,
      `${JSON.stringify({ ...data, kind: kit.kind }, null, 2)}\n`,
    );
    done.push(`${product.name} is now a ${kit.name} (it was other code).`);
    const blueprint = join(root, "products", product.id, "BLUEPRINT.md");
    if (!replaceKind(blueprint, kit.kind))
      left.push(
        `Say in ${product.name}'s BLUEPRINT.md that its kind is ${kit.kind}.`,
      );
  }
  if (done.length > 0) keepKitsOfProducts(root, kits);
  return { done, left };
}

// The company's kits: one for each kind its products have.
function keepKitsOfProducts(root: string, kits: Kit[]): void {
  const kinds = new Set(findProducts(root).products.map((p) => p.kind));
  const company = companyOf(root);
  saveCompany(root, {
    ...company,
    kits: kits.filter((kit) => kinds.has(kit.kind)).map((kit) => kit.id),
  });
}

function replaceKind(file: string, kind: string): boolean {
  if (!existsSync(file)) return false;
  const text = readFileSync(file, "utf8");
  const changed = text.replace(
    /^(- \*\*Kind:\*\* )other-code\b[^.\n]*/m,
    `$1${kind}`,
  );
  if (changed === text) return false;
  writeFileSync(file, changed);
  return true;
}
