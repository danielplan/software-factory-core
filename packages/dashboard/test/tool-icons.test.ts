import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { toolKind, toolsIn } from "../src/lib/agent-files.ts";

// Each of an agent's tools has its own icon in its panel.

for (const agent of ["doodle", "expert", "sieve"])
  test(`no two of ${agent}'s tools look alike`, () => {
    const text = readFileSync(
      new URL(`../../skills/${agent}/tools.md`, import.meta.url),
      "utf8",
    );
    const kinds = toolsIn(text).map((tool) => toolKind(tool.name));
    assert.equal(new Set(kinds).size, kinds.length, kinds.join(", "));
    assert.ok(!kinds.includes("other"), kinds.join(", "));
  });

test("a tool a team added gets the plain one", () => {
  assert.equal(toolKind("fly to the moon"), "other");
});
