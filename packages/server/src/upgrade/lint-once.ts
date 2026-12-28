// 0.16.12: a product whose ESLint has both the strict typed rules and
// SonarJS asks twice what is deprecated, and the second time is the slowest
// rule of all. The settings are the project's own, so the upgrade says what
// to add.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { companyOf } from "./company-of.ts";

const SETTINGS = ["js", "cjs", "mjs", "ts"].map(
  (end) => `eslint.config.${end}`,
);

const asksTwice = (text: string) =>
  text.includes("strictTypeChecked") &&
  text.includes("sonarjs.configs.recommended") &&
  !text.includes("sonarjs/deprecation");

export function lintOnceSaid({ root }: { root: string }): {
  done: string[];
  left: string[];
} {
  // A product's settings are in its folder or at the project's top.
  const folders = [".", ...(companyOf(root).products ?? [])];
  const slow = folders
    .flatMap((folder) => SETTINGS.map((name) => join(folder, name)))
    .filter((file) => {
      const path = join(dirname(root), file);
      return existsSync(path) && asksTwice(readFileSync(path, "utf8"));
    });
  if (slow.length === 0) return { done: [], left: [] };
  return {
    done: [],
    left: [
      `Lint asks twice what is deprecated, which takes about a fifth of its rules' time. Add \`{ rules: { "sonarjs/deprecation": "off" } }\` right after \`sonarjs.configs.recommended\` in ${slow.join(", ")}: \`@typescript-eslint/no-deprecated\` still finds it.`,
    ],
  };
}
