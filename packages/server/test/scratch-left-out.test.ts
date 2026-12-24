import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// The factory's scratch folder holds throwaway files, project copies too:
// every check of this repository and of a new product from a kit leaves it
// out, however deep the copy that holds it.

const repository = new URL("../../../", import.meta.url);
const starter = (kit: string) => `packages/kits/starters/${kit}/`;

const LISTS = [
  "eslint.config.mjs",
  "knip.jsonc",
  ".jscpd.json",
  ".prettierignore",
  ...["eslint.config.mjs", "knip.jsonc", ".jscpd.json", ".prettierignore"].map(
    (file) => `${starter("react-web-app")}${file}`,
  ),
  ...["eslint.config.mjs", "knip.json", ".jscpd.json", ".prettierignore"].map(
    (file) => `${starter("nestjs-backend")}${file}`,
  ),
  ...[
    "eslint.config.cjs",
    "knip.jsonc",
    ".jscpd.json",
    ".prettierignore",
    "jest.config.cjs",
  ].map((file) => `${starter("expo-app")}${file}`),
];

test("every check's settings leave out a scratch folder at any depth", () => {
  const missing = LISTS.filter(
    (file) =>
      !/(\*\*\/|\/)factory\/scratch\//.test(
        readFileSync(new URL(file, repository), "utf8"),
      ),
  );
  assert.deepEqual(missing, []);
});
