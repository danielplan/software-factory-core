// Whether a changed file is inside a product's folder.

import { relative, sep } from "node:path";

export function touches(
  copy: string,
  folder: string,
  changed: string[],
): boolean {
  const inside = relative(copy, folder).split(sep).join("/");
  return changed.some((file) => inside === "" || file.startsWith(`${inside}/`));
}
