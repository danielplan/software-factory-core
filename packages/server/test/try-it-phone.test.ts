import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { Part } from "@software-factory/core";

import { needsOwnBuild } from "../src/extensions/factory/try-it/expo-go.ts";
import { phoneSettings } from "../src/extensions/factory/try-it/phone-settings.ts";
import { TryIts } from "../src/extensions/factory/try-it/run.ts";
import { available } from "./copy-with-shop.ts";

// "Try it" opens a phone app on the owner's phone, with a QR code (#995).

const write = (file: string, content: string) => {
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, content);
};
const json = (file: string, value: unknown) => {
  write(file, JSON.stringify(value));
};

// A copy with one product of the kind given.
function copyOf(kind: "expo-app" | "react-web-app"): string {
  const copy = mkdtempSync(join(tmpdir(), "try-phone-"));
  json(join(copy, "factory", "factory.json"), {
    name: "Beta",
    kits: [kind],
    products: ["app"],
  });
  json(join(copy, "app", "product.json"), {
    id: "app",
    name: "App",
    kind,
    port: 4711,
  });
  return copy;
}

// This computer's name on the made-up network.
const LAN = "kobble.local";
const HOME = { host: LAN, address: LAN };

async function tried(
  copy: string,
  network: { host: string | null; address: string | null },
  open = "",
) {
  const tries = new TryIts({
    project: "/nowhere/project",
    factory: join(copy, "factory"),
    available,
    network: () => network,
    using: {
      copy: () => Promise.resolve({ folder: copy, commit: "abcdef0123" }),
      open: () =>
        Promise.resolve({
          started: [
            { id: "app", address: "http://127.0.0.1:20099/", screen: true },
          ],
          stop: () => Promise.resolve(),
        }),
      situation: () => Promise.resolve({ open, problem: null }),
    },
  });
  tries.start(9);
  for (let i = 0; i < 200 && tries.view(9).state === "starting"; i++)
    await new Promise((done) => setTimeout(done, 5));
  const view = tries.view(9);
  await tries.stopAll();
  return view;
}

test("a phone app gets a code for its own copy and port", async () => {
  const view = await tried(copyOf("expo-app"), HOME);
  assert.ok(view.phone && "url" in view.phone);
  assert.equal(view.phone.url, `exp://${LAN}:20099`);
  assert.ok(view.phone.qr.size > 0);
  assert.equal(view.url, "http://127.0.0.1:20099/");
  const at = await tried(copyOf("expo-app"), HOME, "/orders/7");
  assert.ok(at.phone && "url" in at.phone);
  assert.equal(at.phone.url, `exp://${LAN}:20099/--/orders/7`);
});

test("no code when devices are not let in or there is no network: it says which", async () => {
  const off = await tried(copyOf("expo-app"), {
    host: null,
    address: LAN,
  });
  assert.deepEqual(off.phone, { cannot: "devices-off" });
  const alone = await tried(copyOf("expo-app"), { host: null, address: null });
  assert.deepEqual(alone.phone, { cannot: "no-network" });
});

test("a web product shows no code", async () => {
  const view = await tried(copyOf("react-web-app"), HOME);
  assert.equal(view.phone, null);
});

test("an app Expo Go cannot open says so: its own native parts, or location in the background", async () => {
  const native = copyOf("expo-app");
  const app = join(native, "app");
  json(join(app, "package.json"), {
    dependencies: {
      expo: "1",
      "react-native-maps": "1",
      "react-native-own": "1",
    },
  });
  json(join(app, "node_modules", "expo", "bundledNativeModules.json"), {
    "react-native-maps": "1",
  });
  mkdirSync(join(app, "node_modules", "react-native-maps", "ios"), {
    recursive: true,
  });
  assert.equal(needsOwnBuild(app), false);
  mkdirSync(join(app, "node_modules", "react-native-own", "android"), {
    recursive: true,
  });
  assert.equal(needsOwnBuild(app), true);
  assert.deepEqual((await tried(native, HOME)).phone, { cannot: "expo-go" });
  const background = copyOf("expo-app");
  json(join(background, "app", "app.json"), {
    expo: {
      plugins: [
        ["expo-location", { isAndroidBackgroundLocationEnabled: true }],
      ],
    },
  });
  assert.equal(needsOwnBuild(join(background, "app")), true);
});

test("every address in the app's settings points at the copy, at this computer's network address, or nowhere", () => {
  const copy = mkdtempSync(join(tmpdir(), "try-phone-env-"));
  mkdirSync(join(copy, "factory"));
  write(
    join(copy, "app", ".env"),
    [
      "EXPO_PUBLIC_API_URL=https://api.example.com/v1",
      "EXPO_PUBLIC_API_ANDROID_URL=http://10.0.2.2:3000",
      "EXPO_PUBLIC_API_IOS_URL=http://localhost:3000/",
      "EXPO_PUBLIC_ERRORS=https://key@errors.example.com/2",
      // A service of the owner's on this computer, not one of the copy's.
      "EXPO_PUBLIC_STORE_URL=http://localhost:54321",
      "EXPO_PUBLIC_NAME=Shop",
      "SECRET_URL=https://secret.example.com",
    ].join("\n"),
  );
  const parts = (app: number, backend: number): Part[] => [
    {
      id: "app",
      name: "App",
      area: "products",
      does: "",
      folder: "../app",
      dependsOn: ["api"],
      run: ["expo"],
      port: { fixed: app },
      open: "/",
      phone: "expo-go",
      start: "auto",
      env: { EXPO_PUBLIC_EVENTS: "ws://127.0.0.1:{port:api}/events" },
    },
    {
      id: "api",
      name: "Api",
      area: "products",
      does: "",
      dependsOn: [],
      run: ["api"],
      port: { fixed: backend },
      start: "auto",
    },
  ];
  const [app] = phoneSettings(
    copy,
    parts(20099, 20098),
    parts(8081, 3000),
    LAN,
  );
  assert.deepEqual(app?.env, {
    EXPO_PUBLIC_EVENTS: `ws://${LAN}:20098/events`,
    EXPO_PUBLIC_API_URL: `http://${LAN}:20098/v1`,
    EXPO_PUBLIC_API_ANDROID_URL: `http://${LAN}:20098`,
    EXPO_PUBLIC_API_IOS_URL: `http://${LAN}:20098/`,
    EXPO_PUBLIC_ERRORS: "http://127.0.0.1:9",
    EXPO_PUBLIC_STORE_URL: "http://127.0.0.1:9",
  });
  // Expo builds the files' values into the app: the copy's own file says
  // the new ones.
  assert.match(
    readFileSync(join(copy, "app", ".env.development.local"), "utf8"),
    /^EXPO_PUBLIC_ERRORS='http:\/\/127\.0\.0\.1:9'$/m,
  );
  // Devices not let in: still only the copy, on this computer.
  const [local] = phoneSettings(
    copy,
    parts(20099, 20098),
    parts(8081, 3000),
    null,
  );
  assert.equal(
    local?.env?.["EXPO_PUBLIC_API_IOS_URL"],
    "http://localhost:20098/",
  );
});
