import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";
import { allKits } from "@software-factory/kits";

import { KOBBLE_EXTENSIONS } from "../src/app/modules.ts";
import { copyParts } from "../src/extensions/factory/builder/copy-servers.ts";
import {
  builderEnvOf,
  productSettingsOf,
  withMissingSettings,
} from "../src/extensions/factory/builder/copy-settings.ts";

// The builder's session in a copy knows the copy's own settings, and is told
// what a copy cannot have: a product's ignored settings file with no example
// (#442). Its seed script once failed to log in to the owner's database.

const available = { extensions: KOBBLE_EXTENSIONS, kits: allKits };

async function copyWith(ignored: boolean, made?: string): Promise<string> {
  const copy = mkdtempSync(join(tmpdir(), "copy-settings-"));
  await run("git", ["init", "--quiet", copy]);
  const write = (path: string, text: string) => {
    mkdirSync(join(copy, path, ".."), { recursive: true });
    writeFileSync(join(copy, path), text);
  };
  const json = (path: string, data: unknown) => {
    write(path, JSON.stringify(data));
  };
  json("factory/factory.json", {
    name: "Beta",
    kits: ["other-code"],
    products: ["api"],
  });
  json("api/package.json", { name: "api", scripts: {} });
  json("api/product.json", {
    id: "api",
    name: "API",
    kind: "other-code",
    port: 4300,
    commands: { start: "node server.mjs" },
    copyEnv: { DATABASE_NAME: "api-{port:api}", DATA: "{data}/db" },
  });
  if (ignored) write("api/.gitignore", ".env\n");
  // A copy made from an example has the settings file already.
  if (made) write(`api/${made}`, "DATABASE_NAME=api\n");
  return copy;
}

test("the session gets each product's copy settings, filled in for the copy", async () => {
  const copy = await copyWith(false);
  const parts = copyParts(copy, available);
  const port = parts.find((part) => part.id === "api")?.env?.PORT;
  assert.ok(port);
  assert.deepEqual(productSettingsOf(copy, available), {
    DATABASE_NAME: `api-${port}`,
    DATA: `${copy}-data/db`,
  });
});

test("the builder's session has them beside the copy's place", async () => {
  const copy = await copyWith(false);
  const env = builderEnvOf(copy, available);
  assert.equal(env.FACTORY_COPY, copy);
  assert.equal(env.DATA, `${copy}-data/db`);
  assert.match(env.DATABASE_NAME ?? "", /^api-\d+$/);
});

test("a copy whose factory cannot be read gets no product settings", () => {
  assert.deepEqual(
    productSettingsOf(mkdtempSync(join(tmpdir(), "copy-none-")), available),
    {},
  );
});

test("a product that ignores its settings file with no example is named in the prompt", async () => {
  const copy = await copyWith(true);
  const prompt = "Your task\n\n## Your answer\n\nEnd with STATUS.";
  const told = await withMissingSettings(prompt, copy, available);
  assert.match(told, /`api\/\.env`/);
  assert.match(told, /owner's is never brought/);
  assert.match(told, /\.env\.example/);
  assert.match(told, /card.s page/);
  // Before the answer's section, as the other sections are.
  assert.ok(told.indexOf("api/.env") < told.indexOf("## Your answer"));
});

test("a product whose copy has its settings file, or that ignores nothing, adds nothing", async () => {
  const prompt = "Your task";
  for (const copy of [await copyWith(true, ".env"), await copyWith(false)])
    assert.equal(await withMissingSettings(prompt, copy, available), prompt);
});
