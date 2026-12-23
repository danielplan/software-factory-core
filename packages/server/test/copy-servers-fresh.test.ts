import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { allKits } from "@software-factory/kits";

import { KOBBLE_EXTENSIONS } from "../src/app/modules.ts";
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

// A server left answering in the copy (an earlier card's, after the factory
// ended without stopping it) was taken as already running, so the feature
// check was shown older code (#802).

const available = { extensions: KOBBLE_EXTENSIONS, kits: allKits };

// Serves what version.txt said when it started, as a server does its code.
const SERVER = `
const text = require("node:fs").readFileSync("version.txt", "utf8");
require("node:http")
  .createServer((q, s) => s.end(text))
  .listen(Number(process.argv[process.argv.indexOf("--port") + 1]), "127.0.0.1");
`;

// A copy with one product ("shop"), and the port it gets in the copy.
function copyWithServer() {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), "copy-fresh-")));
  const shop = join(copy, "shop");
  mkdirSync(join(copy, "factory"));
  mkdirSync(shop);
  writeFileSync(
    join(copy, "factory", "factory.json"),
    JSON.stringify({
      name: "Beta",
      kits: ["react-web-app"],
      products: ["shop"],
    }),
  );
  writeFileSync(
    join(shop, "product.json"),
    JSON.stringify({
      id: "shop",
      name: "Shop",
      kind: "react-web-app",
      port: 4711,
    }),
  );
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
  for (let tries = 0; tries < 100; tries++) {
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
