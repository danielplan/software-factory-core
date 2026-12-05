// The keys a product needs from its owner (product.json's "setup"): which
// are set, and saving one. A key is kept in the product's own .env, next to
// its code, where the product reads it. That file stays on this computer
// (the folder's .gitignore names it) and never reaches an agent: a working
// copy gets its settings from the examples, never the owner's
// (the core's copies/settings-files.ts). The page only learns whether a key is set,
// never its value.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  changeEnvText,
  type Product,
  readSettings,
} from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { text } from "./asked.ts";
import type { Route } from "./http.ts";
import { Refused } from "./refused.ts";
import type { Session } from "./session.ts";

const PRODUCT_ENV = ".env";

export type SetupNeedView = Product["setup"][number] & { set: boolean };

// The product's keys, each with whether its .env sets it.
export function keysOf(product: Product): SetupNeedView[] {
  if (product.setup.length === 0) return [];
  const values = readSettings(product.folder, PRODUCT_ENV);
  return product.setup.map((need) => ({
    ...need,
    set: (values[need.key] ?? "").trim() !== "",
  }));
}

// What saving needs of a product: its name, its folder and the keys it asks
// for.
type Keyed = Pick<Product, "name" | "folder"> & { setup: { key: string }[] };

// The page's button: a key saved into its product's .env. Nothing is sent
// back, and a running product starts again with it (not waited for: its
// light says how that goes).
export function productKeyRoutes(session: Session): Record<string, Route> {
  return {
    "POST /api/product-keys": (body) => {
      const id = text(body, "product");
      const state = session.state();
      const product =
        state.mode === "factory"
          ? state.products.find((one) => one.id === id)
          : undefined;
      if (state.mode !== "factory" || !product)
        throw new Refused("There is no such product.");
      const saved = saveKey(product, text(body, "key"), text(body, "value"));
      if ("problem" in saved) throw new Refused(saved.problem);
      session.options.onChange();
      if (state.parts.some((p) => p.id === id && p.light === "running"))
        void session
          .launcherOrRefuse()
          .restart(id)
          .catch(() => undefined);
    },
  };
}

// Keeps the key's value in the product's .env; why not, in plain words,
// when it cannot.
export function saveKey(
  product: Keyed,
  key: string,
  value: string,
): { problem: string } | { saved: true } {
  if (!product.setup.some((need) => need.key === key))
    return { problem: `${product.name} does not ask for ${key}.` };
  const said = value.trim();
  if (said === "") return { problem: "Paste the key first." };
  if (/[\s"'#]/.test(said))
    return {
      problem: "This has spaces, quotes or # in it: copy only the key itself.",
    };
  keepEnvOutOfGit(product.folder);
  const file = join(product.folder, PRODUCT_ENV);
  const before = existsSync(file) ? readFileSync(file, "utf8") : "";
  writeFileSync(file, changeEnvText(before, { [key]: said }));
  return { saved: true };
}

// Git leaves the folder's .env alone; true when its .gitignore had to name
// it. Where git already ignores it (a .gitignore higher up names it), the
// folder is not touched.
export function keepEnvOutOfGit(folder: string): boolean {
  const asked = spawnSync(GIT, [
    "-C",
    folder,
    "check-ignore",
    "-q",
    PRODUCT_ENV,
  ]);
  if (asked.status === 0) return false;
  const file = join(folder, ".gitignore");
  const text = existsSync(file) ? readFileSync(file, "utf8") : "";
  const named = text
    .split(/\r?\n/)
    .some((line) => [".env", "/.env", ".env*", "*.env"].includes(line.trim()));
  if (named) return false;
  const before = text === "" || text.endsWith("\n") ? text : `${text}\n`;
  writeFileSync(file, `${before}${PRODUCT_ENV}\n`);
  return true;
}
