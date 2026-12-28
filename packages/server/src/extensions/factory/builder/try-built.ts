// What a card that changes a product with a built version is tried on
// (product.json's `tryBuilt`): which products that is, what Try it is told,
// and their check, which opens the built version without AI before Try it
// looks. What breaks only when built is then repaired on the card that
// caused it, not found when a release holds everything up.

import { join } from "node:path";

import {
  type Available,
  FACTORY_FOLDER,
  loadFactory,
  type Product,
} from "@software-factory/core";

import type { Shell } from "./checks.ts";
import { checkEnvOf, envOfCopy } from "./copy-env.ts";
import { installIfStale } from "./install.ts";
import { realShell } from "../../../checks/shell.ts";
import { alsoFolders, touchesAny } from "./touches.ts";

// The last lines of a failed check, sent back to Build.
const LAST_LINES = 60;

// The products whose built version the changed files call for; the files are
// asked for only when a product has one.
export async function builtToTry(
  copy: string,
  available: Available,
  changedOf: () => Promise<string[]>,
): Promise<Product[]> {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return [];
  if (!loaded.products.some((product) => product.tryBuilt)) return [];
  const changed = await changedOf();
  return loaded.products.filter((product) => {
    const { tryBuilt } = product;
    if (!tryBuilt) return false;
    const folders = tryBuilt.when
      ? alsoFolders(copy, { alsoChecks: tryBuilt.when })
      : [product.folder];
    return touchesAny(copy, folders, changed);
  });
}

export function builtSection(products: Product[]): string {
  const lines = products.flatMap((product) =>
    product.tryBuilt?.about
      ? [`- **${product.name}** (\`${product.id}\`): ${product.tryBuilt.about}`]
      : [],
  );
  return lines.length > 0
    ? `## Try the built version\n\n${lines.join("\n")}`
    : "";
}

// The products' checks, one after the other: what the first that fails said,
// as the report Build gets; null when all pass. `started`: the copy's
// products run, started with their `tryBuilt` settings.
export async function checkBuilt(
  copy: string,
  products: Product[],
  options: {
    started: boolean;
    shell: Shell | undefined;
    onActivity: (line: string) => void;
  },
): Promise<string | null> {
  const shell = options.shell ?? realShell;
  for (const product of products) {
    const command = product.tryBuilt?.check;
    if (!command) continue;
    options.onActivity(`Checking the built ${product.name}: ${command}`);
    const install = await installIfStale(copy, product.folder, shell);
    const said = install.ok
      ? await shell(product.folder, command, {
          ...envOfCopy(copy, [checkEnvOf(product)]),
          ...(options.started ? { FACTORY_PRODUCTS_BUILT: "1" } : {}),
        })
      : install;
    if (!said.ok) return reportOf(product, command, said.output);
  }
  return null;
}

function reportOf(product: Product, command: string, output: string): string {
  const last = output.trim().split("\n").slice(-LAST_LINES).join("\n");
  return `The built version of ${product.name} does not work. The factory opened it before anybody tried the card (\`${command}\` in the product's folder), and it failed:

\`\`\`
${last}
\`\`\``;
}
