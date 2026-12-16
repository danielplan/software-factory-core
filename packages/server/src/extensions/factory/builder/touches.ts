// Whether a changed file is inside a product's folder, or inside a folder
// its checks also cover (`alsoChecks` in its product.json).

import { relative, resolve, sep } from "node:path";

import type { Product } from "@software-factory/core";

export function touches(
  copy: string,
  folder: string,
  changed: string[],
): boolean {
  const inside = relative(copy, folder).split(sep).join("/");
  return changed.some((file) => inside === "" || file.startsWith(`${inside}/`));
}

// Whether a change counts as a change to the product: in its own folder or
// in one it also checks.
export function counts(
  copy: string,
  product: Pick<Product, "folder" | "alsoChecks">,
  changed: string[],
): boolean {
  return [
    product.folder,
    ...(product.alsoChecks ?? []).map((f) => resolve(copy, f)),
  ]
    .map((folder) => touches(copy, folder, changed))
    .includes(true);
}
