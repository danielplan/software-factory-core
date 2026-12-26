import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  type Check,
  checksAgain,
  runChecks,
  type Shell,
} from "../src/extensions/factory/builder/checks.ts";
import { pastUnreliable } from "../src/extensions/factory/builder/unreliable.ts";
import { verifyHere } from "../src/verify-command.ts";
import { factoryWithProducts, kit } from "./products-stage.ts";

// A product's check as named parts: side by side, all to the end, each with
// a result of its own.

function parts(folder: string): Check[] {
  const own = { folder, product: "App", testFile: "test {file}" };
  const build: Check = { ...own, name: "App: build", command: "build" };
  return [
    build,
    { ...own, name: "App: tests", command: "tests", after: build },
    { ...own, name: "App: lint", command: "lint" },
  ];
}

// A shell where the named commands fail with what is given, and that notes
// what started and ended.
function shellOf(failing: Record<string, string> = {}) {
  const events: string[] = [];
  const shell: Shell = async (_cwd, command) => {
    events.push(`start ${command}`);
    await new Promise((resolve) => setImmediate(resolve));
    events.push(`end ${command}`);
    const output = failing[command];
    return { ok: output === undefined, output: output ?? "" };
  };
  return { shell, events };
}

const folderWith = () => {
  const copy = mkdtempSync(join(tmpdir(), "parts-"));
  mkdirSync(join(copy, "test"));
  writeFileSync(join(copy, "test", "a.test.ts"), "");
  return copy;
};

test("every red part is named with its own output, and a part waits for the one it comes after", async () => {
  const copy = folderWith();
  const { shell, events } = shellOf({
    lint: "lint error: unused",
    build: "build error: broken",
  });
  const ran = await runChecks(copy, parts(copy), shell);
  assert.deepEqual(ran.failed, ["App: build", "App: lint"]);
  assert.match(ran.report, /App: build: `build` failed[\s\S]*broken/);
  assert.match(ran.report, /App: lint: `lint` failed[\s\S]*unused/);
  assert.equal(ran.results?.length, 3);
  assert.ok(events.indexOf("end build") < events.indexOf("start tests"));
});

test("an unreliable test excuses its own part only, never a red lint beside it", async () => {
  const copy = folderWith();
  const red = " FAIL  test/a.test.ts > ticks";
  const { shell } = shellOf({ tests: red, lint: "lint error" });
  const past = await pastUnreliable(
    { copy, changed: [], onActivity: () => undefined, shell },
    await runChecks(copy, parts(copy), shell),
  );
  assert.equal(past.passed, false);
  assert.deepEqual(past.failed, ["App: lint"]);
});

test("after a red part runs again, what it comes after runs before it", async () => {
  const copy = folderWith();
  const { shell, events } = shellOf();
  const again = checksAgain(copy, parts(copy), ["App: tests"], []);
  await runChecks(copy, again, shell);
  assert.deepEqual(
    events.filter((event) => event.startsWith("start")),
    ["start build", "start tests"],
  );
});

test("verify by hand runs every part to the end and names each that failed", async () => {
  const { project, app } = factoryWithProducts();
  const node = (code: string) => `node -e "${code}"`;
  writeFileSync(
    join(app, "product.json"),
    JSON.stringify({
      id: "app",
      name: "app",
      kind: "web",
      commands: {
        verify: [
          { name: "build", command: node("require('fs').mkdirSync('out')") },
          {
            name: "tests",
            command: node("process.exit(require('fs').existsSync('out')?0:2)"),
            after: "build",
          },
          { name: "lint", command: node("console.log('bad');process.exit(1)") },
          { name: "types", command: node("process.exit(1)") },
        ],
      },
    }),
  );
  const lines: string[] = [];
  const code = await verifyHere(project, ["app/x"], [kit], (line) =>
    lines.push(line),
  );
  const said = lines.join("\n");
  assert.equal(code, 1);
  assert.ok(existsSync(join(app, "out")));
  assert.match(said, /✓ app: tests \(\d+ s\)/);
  assert.match(said, /✘ app: lint \(\d+ s\)\nbad/);
  assert.match(said, /✗ app: lint: node[\s\S]*✗ app: types: node/);
});
