// A factory's real environment: a copy of its demo (the prototype setup's
// demo starting point, decision 0055; Kobble's own is examples/acme) as a
// working project. The demo keeps only what is its own (its factory folder,
// each product's product.json, theme, made-up world); the rest of each
// product is the starter of its kit, laid under it, so a product in the
// environment follows its kit whenever the kit changes. Every test that
// crosses parts runs in a fresh copy (decision 0083).

import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

import {
  copyStarter,
  findProducts,
  type Kit,
  type Product,
} from "@software-factory/core";
import { allKits } from "@software-factory/kits";

const starterOf = (product: Product, kits: Kit[]) =>
  kits.find((kit) => kit.kind === product.kind)?.starter;

// The product made whole: its kit's starter laid under the files the demo
// has of its own, which stay as they are. False when its kit has no starter.
export function layStarter(product: Product, kits: Kit[] = allKits): boolean {
  const starter = starterOf(product, kits);
  if (!starter) return false;
  const staging = mkdtempSync(join(tmpdir(), "environment-starter-"));
  try {
    const folder = join(staging, "starter");
    copyStarter(starter, folder, product.id);
    // A made-up world of the demo's own replaces the starter's whole, not
    // situation by situation: a starter's situation would break its check.
    const world = product.world ? join(product.folder, product.world) : null;
    cpSync(folder, product.folder, {
      recursive: true,
      force: false,
      errorOnExist: false,
      filter: (path) =>
        !(
          world &&
          existsSync(world) &&
          path.startsWith(join(folder, product.world ?? ""))
        ),
    });
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
  return true;
}

// The demo at `demo` copied to `into` (a folder that does not exist yet),
// each product made whole from its kit's starter. Not a git repository yet:
// the caller says when (a test starts the server first).
export function makeEnvironment(demo: string, into: string): Product[] {
  cpSync(demo, into, {
    recursive: true,
    filter: (path) => basename(path) !== "node_modules",
  });
  const { products, problems } = findProducts(join(into, "factory"));
  if (problems.length > 0)
    throw new Error(`The demo's products are wrong: ${problems.join("; ")}`);
  for (const product of products) layStarter(product);
  return products;
}

// The files of a product in the demo that its kit's starter also has: the
// starter's are the kit's, so the demo shadows only the few it names (its
// theme, its blueprint, its made-up world). Any other is a copy that would
// drift from the kit.
export function shadowedStarterFiles(
  product: Product,
  kits: Kit[] = allKits,
): string[] {
  const starter = starterOf(product, kits);
  if (!starter || !existsSync(product.folder)) return [];
  return readdirSync(product.folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      join(entry.parentPath, entry.name).slice(product.folder.length + 1),
    )
    .filter((file) => existsSync(join(starter, file)));
}
