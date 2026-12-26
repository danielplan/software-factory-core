import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { allKits } from "../src/index.ts";

// A new product's check runs as parts side by side; they are the steps of the
// starter's own `npm run verify`, so the two never drift apart.

test("each starter's parts are what its own verify script runs", () => {
  const starters = allKits.filter((kit) => kit.starter);
  assert.ok(starters.length >= 3);
  for (const kit of starters) {
    const folder = String(kit.starter);
    const scripts = (
      JSON.parse(readFileSync(join(folder, "package.json"), "utf8")) as {
        scripts: { verify: string };
      }
    ).scripts;
    const inOrder =
      scripts.verify === "node scripts/verify.cjs"
        ? [
            ...readFileSync(
              join(folder, "scripts", "verify.cjs"),
              "utf8",
            ).matchAll(/^ {2}'([\w:]+)',$/gm),
          ].map((match) => match[1] ?? "")
        : [...scripts.verify.matchAll(/npm run ([\w:]+)/g)].map(
            (match) => match[1] ?? "",
          );
    const verify = kit.starterCommands.verify;
    assert.ok(Array.isArray(verify), kit.id);
    const sorted = (scripts: string[]) =>
      scripts.toSorted((a, b) => a.localeCompare(b));
    const run = verify.map((part) => part.command.replace("npm run ", ""));
    assert.deepEqual(sorted(run), sorted(inOrder), kit.id);
  }
});
