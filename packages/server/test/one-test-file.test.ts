import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("running one test file has the limits and setup of the full run", () => {
  const { scripts } = JSON.parse(
    readFileSync(new URL("../../../package.json", import.meta.url), "utf8"),
  ) as { scripts: Record<string, string> };
  assert.equal(
    `${scripts["test:file"]} "packages/*/test/**/*.test.ts"`,
    scripts.test,
  );
});
