// A copy with one product ("shop"), for the tests of what the feature check
// is told about its copy's products.

import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { allKits } from "@software-factory/kits";

import { KOBBLE_EXTENSIONS } from "../src/app/modules.ts";

export const available = { extensions: KOBBLE_EXTENSIONS, kits: allKits };

export function copyWithShop(): string {
  const copy = mkdtempSync(join(tmpdir(), "copy-products-"));
  const shop = join(copy, "shop");
  mkdirSync(join(copy, "factory"), { recursive: true });
  mkdirSync(shop, { recursive: true });
  writeFileSync(
    join(copy, "factory", "factory.json"),
    JSON.stringify({
      name: "Beta",
      kits: ["react-web-app"],
      products: ["shop"],
    }),
  );
  writeFileSync(
    join(shop, "product.json"),
    JSON.stringify({
      id: "shop",
      name: "Shop",
      kind: "react-web-app",
      port: 4711,
    }),
  );
  return copy;
}
