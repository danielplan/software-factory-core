import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// The errors Kobble's server passed over without a word before the lint rule
// refused it: the list may only get shorter. ESLint fails on an entry that no
// longer occurs; this fails on one more. Lower the figure with the list.
const LISTED = 78;

test("the list of errors passed over without a word only gets shorter", () => {
  const listed = JSON.parse(
    readFileSync(
      join(import.meta.dirname, "..", "..", "..", "eslint-suppressions.json"),
      "utf8",
    ),
  ) as Record<string, Record<string, { count: number }>>;
  const rules = new Set(Object.values(listed).flatMap(Object.keys));
  assert.deepEqual([...rules], ["kobble/said-or-why"]);
  const count = Object.values(listed)
    .map((file) => file["kobble/said-or-why"]?.count ?? 0)
    .reduce((sum, one) => sum + one, 0);
  assert.equal(count, LISTED);
});
