// The upgrade takes "How every product is built" out of the agents' ground
// rules: only the template's unchanged lines, never what a team wrote.

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { productRulesMoved } from "../src/upgrade/product-rules-moved.ts";

const TEMPLATE_LINES = [
  "- **Real data only.** Screens show real records; missing data shows an empty, unavailable, loading or error state, never invented sample values.",
  "- **Testing:** rules get fast unit tests; each journey gets an end-to-end check unless the run records why not. Record each check's result separately: a later success can hide an earlier failure.",
];

const rules = (section: string[]) =>
  [
    "# Software Factory",
    "",
    "## Rules",
    "",
    "- Ours.",
    "",
    "## How every product is built",
    "",
    ...section,
    "",
    "## The products",
    "",
    "- Shop.",
    "",
  ].join("\n");

function upgraded(text: string) {
  const root = mkdtempSync(join(tmpdir(), "rules-"));
  try {
    const file = join(root, "AGENTS.md");
    writeFileSync(file, text);
    const said = productRulesMoved(root);
    const again = productRulesMoved(root);
    return { ...said, again, text: readFileSync(file, "utf8") };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("an unchanged section goes, with its heading", () => {
  const { text, done, left, again } = upgraded(rules(TEMPLATE_LINES));
  assert.doesNotMatch(text, /How every product is built|Real data only/);
  assert.match(text, /- Ours\.\n\n## The products\n\n- Shop\./);
  assert.equal(done.length, 1);
  assert.deepEqual(left, []);
  assert.deepEqual(again, { done: [], left: [] });
});

test("what a team changed or added stays, and is named", () => {
  const changed =
    TEMPLATE_LINES[0]?.replace("real records", "true records") ?? "";
  const { text, left } = upgraded(
    rules([changed, TEMPLATE_LINES[1] ?? "", "- Money is in cents."]),
  );
  assert.match(
    text,
    /## How every product is built\n\n- \*\*Real data only\.\*\* Screens show true records/,
  );
  assert.match(text, /- Money is in cents\./);
  assert.doesNotMatch(text, /each journey gets/);
  assert.match(left.join(), /Money is in cents/);
  assert.match(left.join(), /true records/);
});

test("ground rules without the section, or with only a team's own, are left alone", () => {
  for (const text of ["# Rules\n", rules(["- Money is in cents."])]) {
    const said = upgraded(text);
    assert.equal(said.text, text);
    assert.deepEqual(said.done, []);
  }
});
