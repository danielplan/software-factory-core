import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { withSimulatorSettings } from "../src/extensions/factory/phone/settings.ts";
import { available } from "./copy-with-shop.ts";
import { folderOf } from "./phone-fixtures.ts";

// While the check tries a phone app, its addresses point at the copy (#996).

async function copyOf(ignore: string): Promise<string> {
  const copy = folderOf();
  const write = (file: string, content: string) => {
    mkdirSync(join(copy, file, ".."), { recursive: true });
    writeFileSync(join(copy, file), content);
  };
  await run("git", ["init", "-q", copy]);
  write(".gitignore", ignore);
  write(
    "factory/factory.json",
    JSON.stringify({ name: "Beta", kits: ["expo-app"], products: ["app"] }),
  );
  write(
    "app/product.json",
    JSON.stringify({ id: "app", name: "App", kind: "expo-app", port: 4711 }),
  );
  write("app/.env", "EXPO_PUBLIC_WEB=https://example.com/tracker\n");
  return copy;
}

const OWN = "app/.env.development.local";

test("writes the copy's own settings while it is tried, then takes them away", async () => {
  const copy = await copyOf(".env.*\n");
  const said = await withSimulatorSettings(copy, available, () =>
    Promise.resolve(readFileSync(join(copy, OWN), "utf8")),
  );
  assert.match(said, /EXPO_PUBLIC_WEB='http:\/\/127\.0\.0\.1:9'/);
  assert.equal(existsSync(join(copy, OWN)), false);
});

test("writes nothing that git would commit", async () => {
  const copy = await copyOf("node_modules\n");
  await withSimulatorSettings(copy, available, () => {
    assert.equal(existsSync(join(copy, OWN)), false);
    return Promise.resolve();
  });
});
