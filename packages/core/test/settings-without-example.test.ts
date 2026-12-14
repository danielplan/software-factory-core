import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "../src/processes.ts";
import { lacksSettingsExample } from "../src/copies/settings-files.ts";

// A product that ignores its settings file (.env) and keeps no example of
// it leaves a copy without that file: the builder is told (#442).

async function project(files: Record<string, string>): Promise<string> {
  const folder = mkdtempSync(join(tmpdir(), "no-example-"));
  await run("git", ["init", "--quiet", folder]);
  mkdirSync(join(folder, "server"));
  for (const [name, text] of Object.entries(files))
    writeFileSync(join(folder, "server", name), text);
  return join(folder, "server");
}

test("an ignored settings file with no example and none in the copy is lacking", async () => {
  const server = await project({ ".gitignore": ".env\n" });
  assert.equal(await lacksSettingsExample(server), true);
});

test("an example of any usual name, or the file itself, means nothing is lacking", async () => {
  for (const name of [".env.example", ".env.sample", ".env.template", ".env"]) {
    const server = await project({ ".gitignore": ".env\n", [name]: "A=1\n" });
    assert.equal(await lacksSettingsExample(server), false, name);
  }
});

test("a settings file the product does not ignore is not lacking", async () => {
  const server = await project({ "package.json": "{}" });
  assert.equal(await lacksSettingsExample(server), false);
});
