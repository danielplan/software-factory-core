import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { Part } from "@software-factory/core";

import { placeOf } from "../src/extensions/factory/builder/copy-env.ts";
import {
  withCopyProducts,
  withScreens,
} from "../src/extensions/factory/builder/copy-servers.ts";
import { productSettingsOf } from "../src/extensions/factory/builder/copy-settings.ts";
import { ScreensDidNotStart } from "../src/extensions/factory/builder/screens-failed.ts";
import { available, copyWithShop } from "./copy-with-shop.ts";
import { ownPorts } from "./own-ports.ts";

// A start that does not work is tried once more, and a product's second port
// gets a number of each copy's own (#620).

// Counts its starts in "starts.txt"; answers from the start given by
// ANSWERS_FROM on, and before that only says it is warming up.
const SERVER = `
const fs = require("node:fs");
fs.appendFileSync("starts.txt", "x");
const start = fs.readFileSync("starts.txt", "utf8").length;
console.log("warming up, start " + start);
if (start >= Number(process.argv[2]))
  require("node:http").createServer((q, s) => s.end("hi"))
    .listen(Number(process.argv[1]), "127.0.0.1");
else setInterval(() => {}, 1000);
`;

async function start(answersFrom: number) {
  const root = mkdtempSync(join(tmpdir(), "start-again-"));
  const port = (await ownPorts()) + (answersFrom === 2 ? 1 : 2);
  const web: Part = {
    id: "web",
    name: "Web",
    area: "products",
    does: "The shop people open.",
    dependsOn: [],
    run: [process.execPath, "-e", SERVER, String(port), String(answersFrom)],
    port: { fixed: port },
    health: "/",
    open: "/",
    start: "button",
    startSeconds: 2,
  };
  const said: string[] = [];
  const started = () => readFileSync(join(root, "starts.txt"), "utf8").length;
  const run = withScreens(
    root,
    [web],
    (line) => said.push(line),
    (screens) => Promise.resolve(screens.length),
  );
  return { run, said, started };
}

test("a start that fails once is tried once more, and the step runs", async () => {
  const { run, said, started } = await start(2);
  assert.equal(await run, 1);
  assert.equal(started(), 2);
  assert.match(said.join("\n"), /trying once more/);
});

test("a server that never answers is tried twice, and the card shows what it wrote", async () => {
  const { run, started } = await start(9);
  await assert.rejects(
    run,
    (error: unknown) =>
      error instanceof ScreensDidNotStart &&
      /tried twice/.test(error.message) &&
      /never opened/.test(error.message) &&
      /warming up, start 2/.test(error.message),
  );
  assert.equal(started(), 2);
});

// A server with a second port, which it takes from METRICS_PORT.
const TWO_PORTS = `
const http = require("node:http");
http.createServer((q, s) => s.end(process.env.METRICS_PORT))
  .listen(Number(process.argv[process.argv.indexOf("--port") + 1]), "127.0.0.1");
http.createServer((q, s) => s.end("metrics"))
  .listen(Number(process.env.METRICS_PORT), "127.0.0.1");
`;

function copyWithTwoPorts(number: number) {
  const copy = copyWithShop();
  const shop = join(copy, "shop");
  writeFileSync(
    join(shop, "package.json"),
    JSON.stringify({ scripts: { dev: "node server.cjs" } }),
  );
  writeFileSync(join(shop, "server.cjs"), TWO_PORTS);
  writeFileSync(
    join(shop, "product.json"),
    JSON.stringify({
      id: "shop",
      name: "Shop",
      kind: "react-web-app",
      port: 4711,
      extraPorts: { METRICS_PORT: 9100 },
      copyEnv: { SHOP_METRICS: "{port:shop:METRICS_PORT}" },
    }),
  );
  const places = process.env.KOBBLE_COPY_PLACES ?? "";
  mkdirSync(places, { recursive: true });
  writeFileSync(join(places, String(number)), copy);
  assert.ok(placeOf(copy));
  return copy;
}

test("two copies of a product with a second port both start, each on ports of its own", async () => {
  // From place 61 up: the factory gives real copies the lowest free place, so
  // a low one here would take the ports of a copy running on this computer.
  const first = 61 + (process.pid % 30);
  const one = copyWithTwoPorts(first);
  const two = copyWithTwoPorts(first + 30);
  const metricsOf = async (address: string) =>
    await (await fetch(address)).text();
  await withCopyProducts(
    one,
    available,
    () => {},
    async (a) => {
      await withCopyProducts(
        two,
        available,
        () => {},
        async (b) => {
          const ports = await Promise.all(
            [a, b].map((started) => metricsOf(started[0]?.address ?? "")),
          );
          assert.notEqual(ports[0], ports[1]);
          assert.ok(!ports.includes("9100"));
          // What another product, or a script of the builder's, is told.
          assert.equal(
            productSettingsOf(one, available).SHOP_METRICS,
            ports[0],
          );
          assert.equal(
            productSettingsOf(one, available).METRICS_PORT,
            ports[0],
          );
        },
      );
    },
  );
});
