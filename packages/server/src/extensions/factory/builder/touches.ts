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
  return changed.some(
    // `alsoChecks` may name a single file, such as the root package.json.
    (file) => inside === "" || file === inside || file.startsWith(`${inside}/`),
  );
}

// The folders a product also checks, as paths in the copy.
export function alsoFolders(
  copy: string,
  product: Pick<Product, "alsoChecks">,
): string[] {
  return (product.alsoChecks ?? []).map((folder) => resolve(copy, folder));
}

export function touchesAny(
  copy: string,
  folders: string[],
  changed: string[],
): boolean {
  return folders.some((folder) => touches(copy, folder, changed));
}

// Whether a change counts as a change to the product: in its own folder or
// in one it also checks.
export function counts(
  copy: string,
  product: Pick<Product, "folder" | "alsoChecks">,
  changed: string[],
): boolean {
  const folders = [product.folder, ...alsoFolders(copy, product)];
  return touchesAny(copy, folders, changed);
}
