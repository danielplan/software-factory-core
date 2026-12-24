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

// A high place of its own for a copy whose shop is started: the run's first
// places give the ports the real copies of this computer use (20099 and on),
// where a server may answer for the shop. `nth` tells a run's copies apart.
export function takeHighPlace(copy: string, nth: number): void {
  const places = process.env.KOBBLE_COPY_PLACES ?? "";
  mkdirSync(places, { recursive: true });
  writeFileSync(join(places, String(61 + ((process.pid + nth) % 60))), copy);
}
