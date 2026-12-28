import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import {
  placeOf,
  PORTS_EACH,
} from "../src/extensions/factory/builder/copy-env.ts";
import {
  withCopyProducts,
  withRestartableCopyProducts,
  withScreens,
} from "../src/extensions/factory/builder/copy-servers.ts";
import { ScreensDidNotStart } from "../src/extensions/factory/builder/screens-failed.ts";
import { available, copyWithShop } from "./copy-with-shop.ts";
import { waitTime } from "./waiting.ts";

// A server left answering in the copy (an earlier card's, after the factory
// ended without stopping it) was taken as already running, so the feature
// check was shown older code (#802).

// Serves what version.txt said when it started, as a server does its code.
const SERVER = `
console.log("serving what version.txt says");
const text = require("node:fs").readFileSync("version.txt", "utf8");
require("node:http")
  .createServer((q, s) => s.end(text))
  .listen(Number(process.argv[process.argv.indexOf("--port") + 1]), "127.0.0.1");
`;

// The copy with one product ("shop"), given a server to start, and the port
// it gets in the copy.
function copyWithServer() {
  const copy = copyWithShop();
  const shop = join(copy, "shop");
  writeFileSync(
    join(shop, "package.json"),
    JSON.stringify({ scripts: { dev: "node server.cjs" } }),
  );
  writeFileSync(join(shop, "server.cjs"), SERVER);
  writeFileSync(join(shop, "version.txt"), "new code");
  const place = placeOf(copy);
  assert.ok(place);
  return { copy, shop, port: place.port + PORTS_EACH - 1 };
}

// The server an earlier card left running: older code on the copy's port.
async function leftOver(shop: string, port: number) {
  writeFileSync(join(shop, "version.txt"), "old code");
  const child = spawn(
    process.execPath,
    ["server.cjs", "--port", String(port)],
    {
      cwd: shop,
      stdio: "ignore",
      detached: true,
    },
  );
  await answering(port);
  writeFileSync(join(shop, "version.txt"), "new code");
  return child;
}

async function answering(port: number): Promise<void> {
  for (const inTime = waitTime(); inTime();) {
    try {
      await (await fetch(`http://127.0.0.1:${String(port)}/`)).text();
      return;
    } catch {
      await new Promise((done) => setTimeout(done, 50));
    }
  }
  throw new Error("The left-over server never answered.");
}

const seen = async (started: { address: string }[]) =>
  await (await fetch(started[0]?.address ?? "")).text();

for (const [how, run] of [
  [
    "the feature check",
    async (copy: string, said: string[]) =>
      await withRestartableCopyProducts(
        copy,
        available,
        (line) => said.push(line),
        (open) => seen(open.started),
      ),
  ],
  [
    "a try-out",
    async (copy: string, said: string[]) =>
      await withCopyProducts(copy, available, (line) => said.push(line), seen),
  ],
] as const)
  test(
    `${how} stops a server left in the copy and sees the copy's code`,
    { skip: process.platform === "win32" },
    async () => {
      const { copy, shop, port } = copyWithServer();
      const left = await leftOver(shop, port);
      const said: string[] = [];
      try {
        assert.equal(await run(copy, said), "new code");
        assert.notEqual(left.exitCode ?? left.signalCode, null);
        assert.match(said.join("\n"), /Stopped 1 program left running/);
      } finally {
        left.kill("SIGKILL");
        rmSync(copy, { recursive: true, force: true });
      }
    },
  );

test("what the products started for a step wrote can be read, also by address", async () => {
  const { copy, port } = copyWithServer();
  try {
    await withRestartableCopyProducts(
      copy,
      available,
      () => {},
      async (open) => {
        // The line may arrive a moment after the server answers.
        for (const inTime = waitTime(); inTime();) {
          if (open.written()[0]?.lines.length) break;
          await new Promise((done) => setTimeout(done, 50));
        }
        const [app] = open.written();
        assert.equal(app?.id, "shop");
        assert.ok(app.ports.includes(port));
        assert.match(app.lines.join("\n"), /serving what version.txt says/);
      },
    );
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});

test("a server that answers already and was not stopped stops the step, which says why", async () => {
  const { copy, shop, port } = copyWithServer();
  const left = await leftOver(shop, port);
  let worked = false;
  try {
    // Started without the clearing: the left-over server is still there.
    await assert.rejects(
      withScreens(
        join(copy, "factory"),
        [
          {
            id: "shop",
            name: "Shop",
            area: "products",
            does: "The shop people open.",
            dependsOn: [],
            run: [process.execPath, "server.cjs", "--port", String(port)],
            folder: shop,
            port: { fixed: port },
            health: "/",
            open: "/",
            start: "button",
          },
        ],
        () => {},
        () => {
          worked = true;
          return Promise.resolve();
        },
      ),
      (error: unknown) =>
        error instanceof ScreensDidNotStart &&
        /\*\*Shop\*\*/.test(error.message) &&
        /older code/.test(error.message),
    );
    assert.equal(worked, false);
    assert.equal(left.exitCode, null);
  } finally {
    left.kill("SIGKILL");
    rmSync(copy, { recursive: true, force: true });
  }
});
