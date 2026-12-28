import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { lintOnceSaid } from "../src/upgrade/lint-once.ts";
import { MIGRATIONS } from "../src/upgrade/migrations.ts";

// A product that asks twice what is deprecated is told how to ask once.

test("the upgrade names the lint settings that ask twice, and only those", () => {
  assert.ok(MIGRATIONS.some((one) => one.run === lintOnceSaid));
  const project = mkdtempSync(join(tmpdir(), "lint-"));
  const root = join(project, "factory");
  for (const folder of [root, join(project, "app")]) mkdirSync(folder);
  writeFileSync(
    join(root, "factory.json"),
    JSON.stringify({ name: "Co", products: ["app"] }),
  );
  const settings = join(project, "app", "eslint.config.mjs");
  const both =
    "...tseslint.configs.strictTypeChecked,\nsonarjs.configs.recommended,\n";
  writeFileSync(settings, both);
  assert.match(
    lintOnceSaid({ root }).left[0] ?? "",
    /app\/eslint\.config\.mjs/,
  );
  writeFileSync(settings, `${both}{ rules: { "sonarjs/deprecation": "off" } }`);
  assert.deepEqual(lintOnceSaid({ root }).left, []);
  // Without the typed rules nothing else says it.
  writeFileSync(settings, "sonarjs.configs.recommended,");
  assert.deepEqual(lintOnceSaid({ root }).left, []);
});

test("a new product asks once from the start", () => {
  for (const file of [
    "react-web-app/eslint.config.mjs",
    "nestjs-backend/eslint.config.mjs",
    "expo-app/eslint.config.cjs",
  ])
    assert.match(
      readFileSync(
        new URL(`../../kits/starters/${file}`, import.meta.url),
        "utf8",
      ),
      /sonarjs\/deprecation['"]: ['"]off/,
      file,
    );
});
