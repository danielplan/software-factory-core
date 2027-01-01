import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { quickChecks } from "../src/extensions/factory/builder/quick-checks.ts";
import { available, project } from "./builder-stage.ts";

// The build line's Quick check: the checks near a change, or none when they
// cannot say enough about it, so all tests run in their place.

async function copyWith(
  files: Record<string, string>,
  commands: Record<string, unknown> = {},
) {
  const { copy } = await project(commands);
  const made = await copy("card-2");
  await made.prepareSharedBranch("factory/issue-2");
  const { path } = made;
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(path, file)), { recursive: true });
    writeFileSync(join(path, file), text);
  }
  await run("git", ["-C", path, "add", "."]);
  return path;
}

const PACKAGE = JSON.stringify({
  scripts: { test: "node --test", typecheck: "tsc" },
});
const said: string[] = [];
const quick = (path: string, changed: string[]) =>
  quickChecks(path, available, changed, (line) => said.push(line));

test("code with a test near it: that test and the types, not every test", async () => {
  const path = await copyWith({
    "app/package.json": PACKAGE,
    "app/price.ts": "export const price = 1;\n",
    "app/price.test.ts": 'import "./price.ts";\n',
    "app/other.test.ts": "export {};\n",
  });
  const checks = quick(path, ["app/price.ts"]);
  const commands = checks?.map((one) => one.command) ?? [];
  assert.equal(commands.length, 2);
  assert.match(commands[0] ?? "", /price\.test\.ts/);
  assert.doesNotMatch(commands[0] ?? "", /other\.test\.ts/);
  assert.equal(commands[1], "npm run typecheck");
  assert.ok(checks?.every((one) => one.env?.FACTORY_COPY === path));
});

test("code no test imports: all tests", async () => {
  const path = await copyWith({
    "app/package.json": PACKAGE,
    "app/alone.ts": "export const alone = 1;\n",
  });
  assert.equal(quick(path, ["app/alone.ts"]), null);
});

test("only a click-through's helper: not every test", async () => {
  const path = await copyWith({
    "app/package.json": PACKAGE,
    "app/e2e/helpers.ts": "export const open = 1;\n",
    "app/e2e/order.spec.ts": 'import "./helpers.ts";\n',
  });
  const checks = quick(path, ["app/e2e/helpers.ts"]);
  assert.deepEqual(
    checks?.map((one) => one.command),
    ["npm run typecheck"],
  );
});

test("only a text: no test is missed", async () => {
  const path = await copyWith({ "app/README.md": "Hello" });
  assert.deepEqual(quick(path, ["app/README.md"]), []);
});

test("the small checks of the whole project run whatever changed", async () => {
  const path = await copyWith(
    { "app/README.md": "Hello" },
    { quick: [{ name: "dead code", command: "npm run deadcode" }] },
  );
  assert.deepEqual(
    quick(path, ["app/README.md"])?.map((one) => [one.name, one.command]),
    [["App: dead code", "npm run deadcode"]],
  );
});

test("a changed text that a test looks for: that test", async () => {
  const path = await copyWith({
    "app/package.json": PACKAGE,
    "app/guides/ask/help.md": "Ask.",
    "app/guides.test.ts": 'readFileSync(join(folder, "ask/help.md"));\n',
  });
  const checks = quick(path, ["app/guides/ask/help.md"]);
  assert.match(checks?.[0]?.command ?? "", /guides\.test\.ts/);
});
