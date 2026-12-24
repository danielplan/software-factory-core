// 0.16.5: the factory's scratch folder holds throwaway files, project copies
// too, and a product's checks and tests picked them up. Their settings are
// the project's own, so the upgrade says what to add, in a line, when some do not
// name the folder yet.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { companyOf } from "./company-of.ts";

// The settings of the checks and tests that search folders.
const SETTINGS = [
  ".prettierignore",
  ".jscpd.json",
  "knip.json",
  "knip.jsonc",
  "knip.ts",
  ...["js", "cjs", "mjs", "ts"].flatMap((end) => [
    `eslint.config.${end}`,
    `jest.config.${end}`,
  ]),
];

export function scratchLeftOutSaid({ root }: { root: string }): {
  done: string[];
  left: string[];
} {
  const products = companyOf(root).products ?? [];
  // A product's settings are in its folder or at the project's top.
  const folders = [".", ...products].map((f) => join(dirname(root), f));
  const lacking = folders.some((folder) =>
    SETTINGS.map((name) => join(folder, name)).some(
      (file) =>
        existsSync(file) &&
        !readFileSync(file, "utf8").includes("factory/scratch"),
    ),
  );
  if (products.length === 0 || !lacking) return { done: [], left: [] };
  return {
    done: [],
    left: [
      "Add `**/factory/scratch/**` to what your products' checks and tests leave out (the ignore lists of ESLint, knip, jscpd and Prettier, and Jest's testPathIgnorePatterns), so throwaway files there stay out of their results.",
    ],
  };
}
