// The look of the product the team's sketches are drawn in: the theme
// tokens of its screen (colours, corners, font) as its own theme file says
// them in `:root`, read the way shadcn-style themes name them (--primary,
// --card, --border, --radius …). The board draws screen sketches with these
// tokens, so a sketch looks close to the app it changes, not like Kobble.
// None found: the sketch keeps Kobble's own look.

import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import {
  findProducts,
  fitsLookToken,
  type Product,
} from "@software-factory/core";
import { allKits } from "@software-factory/kits";

// Where a product with a screen usually keeps its theme, from its folder.
const THEME_FILES = [
  "src/routes/layout.css",
  "src/app.css",
  "src/index.css",
  "src/styles.css",
  // The React web app kit's starter keeps its theme here.
  "src/theme.css",
  "src/styles/globals.css",
  "app/globals.css",
  "styles/globals.css",
];

const MAX_TOKENS = 400;

export type Look = Record<string, string>;

let kept: { at: string; changed: number; look: Look } | null = null;

export function productLook(root: string): Look {
  const file = themeFileOf(root);
  if (!file) return {};
  const changed = statSync(file).mtimeMs;
  if (kept?.at === file && kept.changed === changed) return kept.look;
  const look = tokensIn(readFileSync(file, "utf8"));
  kept = { at: file, changed, look };
  return look;
}

// The theme file of the first product with a screen that has one.
function themeFileOf(root: string): string | null {
  const shown = findProducts(root).products.filter(hasScreen);
  for (const product of shown)
    for (const name of THEME_FILES) {
      const file = join(product.folder, name);
      if (isFile(file)) return file;
    }
  return null;
}

function hasScreen(product: Product): boolean {
  return Boolean(
    product.screen ??
    allKits.some((kit) => kit.kind === product.kind && kit.screen),
  );
}

function isFile(file: string): boolean {
  try {
    return statSync(file).isFile();
  } catch {
    return false;
  }
}

// The custom properties of the theme's first `:root` block (its light
// look), and its font and corners from `@theme` (Tailwind 4).
export function tokensIn(css: string): Look {
  const look: Look = {};
  for (const block of [blockOf(css, ":root"), blockOf(css, "@theme")])
    for (const rule of block.split(";")) {
      const colon = rule.indexOf(":");
      const name = rule.slice(0, colon).trim();
      // Quote marks around a font's name are taken off ("Inter Variable",
      // sans-serif is the same font without them); the board refuses them.
      const value = rule
        .slice(colon + 1)
        .replaceAll(/["']/g, "")
        .trim();
      if (colon < 0 || !name.startsWith("--") || name in look) continue;
      // Only what the board takes: one rule, the core's, so a token kept
      // always fits the drawing it goes into.
      if (!value || !fitsLookToken(name, value)) continue;
      if (Object.keys(look).length >= MAX_TOKENS) break;
      look[name] = value;
    }
  return look;
}

// The body of the first block whose selector starts with the given words.
function blockOf(css: string, selector: string): string {
  const plain = css.replaceAll(/\/\*[\s\S]*?\*\//g, "");
  const at = plain.search(new RegExp(`(^|[\\s}])${escaped(selector)}[^{]*\\{`));
  if (at < 0) return "";
  const open = plain.indexOf("{", at);
  let depth = 0;
  for (let index = open; index < plain.length; index++) {
    if (plain[index] === "{") depth++;
    if (plain[index] === "}") depth--;
    if (depth === 0) return plain.slice(open + 1, index);
  }
  return "";
}

function escaped(words: string): string {
  return words.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
