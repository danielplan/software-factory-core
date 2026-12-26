import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { Phones } from "../src/extensions/factory/phone/phones.ts";
import { TryIts } from "../src/extensions/factory/try-it/run.ts";
import { available } from "./copy-with-shop.ts";
import { computerWith, deviceOf, folderOf, soon } from "./phone-fixtures.ts";

// "Open on the simulator" in Try it (#996).

function copyOfPhoneApp(): string {
  const copy = folderOf();
  const json = (file: string, value: unknown) => {
    mkdirSync(join(copy, file, ".."), { recursive: true });
    writeFileSync(join(copy, file), JSON.stringify(value));
  };
  json("factory/factory.json", {
    name: "Beta",
    kits: ["expo-app"],
    products: ["app"],
  });
  json("app/product.json", {
    id: "app",
    name: "App",
    kind: "expo-app",
    port: 4711,
  });
  return copy;
}

async function running(memory: number) {
  const copy = copyOfPhoneApp();
  const closed: string[] = [];
  const windows: boolean[] = [];
  const phones = new Phones({
    folder: folderOf(),
    computer: computerWith("linux"),
    memory: () => memory,
    pollMs: 5,
    start: (_platform, _app, window) => {
      windows.push(window);
      return Promise.resolve(deviceOf(closed));
    },
  });
  const started = [
    { id: "app", address: "http://127.0.0.1:20099/", screen: true },
  ];
  const tries = new TryIts({
    project: "/nowhere/project",
    factory: join(copy, "factory"),
    available,
    phones,
    network: () => ({ host: null, address: null, expoUser: null }),
    using: {
      copy: () => Promise.resolve({ folder: copy, commit: "abcdef0123" }),
      open: () => Promise.resolve({ started, stop: () => Promise.resolve() }),
      situation: () => Promise.resolve({ open: "", problem: null }),
    },
  });
  tries.start(9);
  await soon(() => tries.view(9).state === "running");
  return { tries, closed, windows };
}

test("opens on the screen, and closes when Kobble stops", async () => {
  const { tries, closed, windows } = await running(64 * 1024 ** 3);
  assert.deepEqual(tries.view(9).simulator?.ready, ["android"]);
  tries.simulator(9, "android");
  await soon(() => tries.view(9).simulator?.state === "open");
  assert.deepEqual(windows, [true]);
  await tries.stopAll();
  assert.deepEqual(closed, ["closed"]);
});

test("with too little memory it says so and starts nothing", async () => {
  const { tries, windows } = await running(1024 ** 3);
  tries.simulator(9, "android");
  assert.equal(tries.view(9).simulator?.why, "memory");
  assert.deepEqual(windows, []);
  await tries.stopAll();
});
