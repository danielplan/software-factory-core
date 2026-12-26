import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { Part } from "@software-factory/core";

import { freePort } from "../../../scripts/test-ports.ts";
import { needsOwnBuild } from "../src/extensions/factory/try-it/expo-go.ts";
import { phoneSettings } from "../src/extensions/factory/try-it/phone-settings.ts";
import { TryIts } from "../src/extensions/factory/try-it/run.ts";
import { lanAddress } from "../src/lan-address.ts";
import { available } from "./copy-with-shop.ts";
import { waitTime } from "./waiting.ts";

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

type Net = {
  host: string | null;
  address: string | null;
  expoUser?: string;
};

const triesOf = (
  copy: string,
  network: Net,
  started = [{ id: "app", address: "http://127.0.0.1:20099/", screen: true }],
  open = "",
) =>
  new TryIts({
    project: "/nowhere/project",
    factory: join(copy, "factory"),
    available,
    network: () => ({ expoUser: null, ...network }),
    using: {
      copy: () => Promise.resolve({ folder: copy, commit: "abcdef0123" }),
      open: () => Promise.resolve({ started, stop: () => Promise.resolve() }),
      situation: () => Promise.resolve({ open, problem: null }),
    },
  });

async function runningView(tries: TryIts) {
  tries.start(9);
  for (
    const inTime = waitTime();
    inTime() && tries.view(9).state === "starting";
  )
    await new Promise((done) => setTimeout(done, 5));
  return tries.view(9);
}

async function tried(copy: string, network: Net, open = "") {
  const tries = triesOf(copy, network, undefined, open);
  const view = await runningView(tries);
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
  assert.ok(off.phone && "cannot" in off.phone);
  assert.equal(off.phone.cannot, "devices-off");
  const alone = await tried(copyOf("expo-app"), { host: null, address: null });
  assert.ok(alone.phone && "cannot" in alone.phone);
  assert.equal(alone.phone.cannot, "no-network");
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
  const phone = (await tried(native, HOME)).phone;
  assert.ok(phone && "cannot" in phone);
  assert.equal(phone.cannot, "expo-go");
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

// A backend as the kit's: it listens where HOST says, else on this computer.
const BACKEND =
  "require('node:http').createServer((q, s) => s.end('items')).listen(Number(process.env.PORT), process.env.HOST ?? '127.0.0.1', () => console.log('up'))";

const answer = (url: string) =>
  fetch(url, { signal: AbortSignal.timeout(5000) }).then(
    (response) => response.text(),
    () => "nothing answers",
  );

test("the backend the phone app needs answers at this computer's network address, only when devices are let in", async (t) => {
  const lan = lanAddress();
  if (!lan) {
    t.skip("this computer is on no network");
    return;
  }
  const copy = mkdtempSync(join(tmpdir(), "try-phone-backend-"));
  const port = await freePort();
  const parts: Part[] = [
    {
      id: "app",
      name: "App",
      area: "products",
      does: "",
      dependsOn: ["api"],
      run: ["expo"],
      phone: "expo-go",
      start: "auto",
    },
    {
      id: "api",
      name: "Api",
      area: "products",
      does: "",
      dependsOn: [],
      run: [process.execPath, "-e", BACKEND],
      port: { fixed: port },
      env: { PORT: String(port) },
      start: "auto",
    },
  ];
  for (const [host, expected] of [
    [lan, "items"],
    [null, "nothing answers"],
  ] as const) {
    const api = phoneSettings(copy, parts, parts, host)[1];
    const program = spawn(process.execPath, ["-e", BACKEND], {
      env: { PATH: process.env["PATH"], ...api?.env },
    });
    try {
      await new Promise((up) => program.stdout.once("data", up));
      assert.equal(await answer(`http://${lan}:${String(port)}/`), expected);
      assert.equal(await answer(`http://127.0.0.1:${String(port)}/`), "items");
    } finally {
      program.kill();
      await new Promise((gone) => program.once("close", gone));
    }
  }
});

// Expo's development server, as far as the phone's first question goes: its
// manifest names the bundle at the address it was asked by.
const expo = () =>
  createServer((asked, response) => {
    response.writeHead(200, {
      "content-type": "application/expo+json",
      "expo-signature": "sig",
    });
    response.end(
      JSON.stringify({
        launchAsset: { url: `http://${asked.headers.host ?? ""}/bundle` },
        extra: { expoGo: { debuggerHost: asked.headers.host } },
      }),
    );
  });

type Manifest = {
  launchAsset: { url: string };
  extra: { expoGo: { username?: string } };
};

// What the phone reads at the code's address.
const manifestAt = (url: string) =>
  new Promise<{ signed: boolean; manifest: Manifest }>((done, failed) => {
    const asked = request(
      url.replace("exp:", "http:"),
      { headers: { "expo-platform": "ios" } },
      (response) => {
        let text = "";
        response.on("data", (more) => (text += String(more)));
        response.on("end", () => {
          done({
            signed: "expo-signature" in response.headers,
            manifest: JSON.parse(text) as Manifest,
          });
        });
      },
    );
    asked.on("error", failed);
    asked.end();
  });

test("the phone is told who is signed in to Expo here, which the closed copy's Expo leaves out", async () => {
  const server = expo();
  const port = await freePort();
  await new Promise<void>((up) => server.listen(port, "127.0.0.1", up));
  const copy = copyOf("expo-app");
  const tries = triesOf(
    copy,
    { host: "127.0.0.1", address: "127.0.0.1", expoUser: "ada" },
    [{ id: "app", address: `http://127.0.0.1:${String(port)}/`, screen: true }],
  );
  try {
    const view = await runningView(tries);
    assert.ok(view.phone && "url" in view.phone);
    const { manifest, signed } = await manifestAt(view.phone.url);
    assert.equal(manifest.extra.expoGo.username, "ada");
    assert.equal(
      manifest.launchAsset.url,
      `http://127.0.0.1:${String(port)}/bundle`,
    );
    // Changed, so the signature no longer holds.
    assert.equal(signed, false);
    // Only the app's description: Expo keeps other addresses for this
    // computer, and the door would ask them as this computer.
    const door = view.phone.url;
    const http = door.replace("exp:", "http:");
    assert.equal((await fetch(`${http}/open-stack-frame`)).status, 404);
    assert.equal((await fetch(http, { method: "POST" })).status, 404);
    assert.equal((await manifestAt(`${door}/--/orders`)).signed, false);
    await tries.stopAll();
    await assert.rejects(manifestAt(door));
  } finally {
    await tries.stopAll();
    server.close();
  }
});

test("a project with a web product and a phone app links each web version by name, the app first", async () => {
  const copy = copyOf("expo-app");
  json(join(copy, "factory", "factory.json"), {
    name: "Beta",
    kits: ["expo-app", "react-web-app"],
    products: ["shop", "app"],
  });
  json(join(copy, "shop", "product.json"), {
    id: "shop",
    name: "Shop",
    kind: "react-web-app",
    port: 4712,
  });
  const started = [
    { id: "shop", address: "http://127.0.0.1:20098/", screen: true },
    { id: "app", address: "http://127.0.0.1:20099/", screen: true },
  ];
  const tries = triesOf(copy, HOME, started, "/basket");
  const view = await runningView(tries);
  await tries.stopAll();
  assert.deepEqual(view.phone?.screens, [
    { name: "App", url: "http://127.0.0.1:20099/" },
    { name: "Shop", url: "http://127.0.0.1:20098/basket" },
  ]);
});
