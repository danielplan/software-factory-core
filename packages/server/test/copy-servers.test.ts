import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { Part } from "@software-factory/core";

import { onOwnPorts } from "../src/extensions/factory/builder/copy-ports.ts";
import {
  withCopyEnv,
  withScreens,
} from "../src/extensions/factory/builder/copy-servers.ts";
import {
  ScreensDidNotStart,
  shortened,
} from "../src/extensions/factory/builder/screens-failed.ts";

// The feature check's products are started by the factory, on the copy's
// own ports, and stopped after its step: the agent cannot keep a server
// running itself (#394).

const SERVE =
  "require('node:http').createServer((q, s) => s.end('hi')).listen(Number(process.argv[1]), '127.0.0.1')";

function web(port: number): Part {
  return {
    id: "web",
    name: "Web",
    area: "products",
    does: "The shop people open.",
    dependsOn: ["api"],
    run: [process.execPath, "-e", SERVE, String(port)],
    port: { fixed: port },
    open: "/",
    env: { BACKEND_URL: "http://127.0.0.1:4712" },
    start: "button",
  };
}

const api: Part = {
  id: "api",
  name: "Api",
  area: "products",
  does: "Works behind the shop.",
  dependsOn: [],
  run: [process.execPath, "-e", SERVE, "4712"],
  port: { fixed: 4712 },
  start: "button",
};

const world: Part = {
  id: "world",
  name: "World",
  area: "factory",
  does: "The factory's own.",
  dependsOn: [],
  run: ["world", "4713"],
  port: { fixed: 4713 },
  start: "auto",
};

test("a copy's products move to the copy's last ports, in their commands and settings too", () => {
  const [moved, movedApi, kept] = onOwnPorts(
    [web(4711), api, world],
    20_000,
  ) as [Part, Part, Part];
  assert.deepEqual(moved.port, { fixed: 20_099 });
  assert.equal(moved.run?.at(-1), "20099");
  assert.deepEqual(moved.env, { BACKEND_URL: "http://127.0.0.1:20098" });
  assert.deepEqual(movedApi.port, { fixed: 20_098 });
  // The factory's own parts stay where they are.
  assert.equal(kept, world);
});

test("the screens run while the step works, at their address, and stop after it", async () => {
  const root = mkdtempSync(join(tmpdir(), "copy-servers-400-"));
  // Ports of its own, apart from other test runs on this computer.
  const first = 40_000 + (process.pid % 200) * 100;
  const parts = onOwnPorts([web(4711), api], first);
  const said: string[] = [];
  const addresses: string[] = [];
  const answer = await withScreens(
    root,
    parts,
    (line) => said.push(line),
    async (started) => {
      // The screen, and the server that came up behind it (#686).
      assert.deepEqual(
        started.map((one) => [one.id, one.screen]),
        [
          ["web", true],
          ["api", false],
        ],
      );
      assert.equal(
        started[1]?.address,
        `http://127.0.0.1:${String(first + 98)}`,
      );
      const address = started[0]?.address ?? "";
      assert.equal(address, `http://127.0.0.1:${String(first + 99)}/`);
      addresses.push(address);
      return await (await fetch(address)).text();
    },
  );
  assert.equal(answer, "hi");
  assert.match(said.join("\n"), /Starting the copy's products/);
  await assert.rejects(fetch(addresses[0] ?? ""));
});

test("a copy without screens starts nothing", async () => {
  const started = await withScreens(
    "/nowhere",
    [api],
    () => {},
    (s) => Promise.resolve(s),
  );
  assert.deepEqual(started, []);
});

// A product that stops at once, saying why on its way out.
const crashing: Part = {
  id: "web",
  name: "Web",
  area: "products",
  does: "The shop people open.",
  dependsOn: [],
  run: [
    process.execPath,
    "-e",
    "console.error('Error: ENOENT: no such file or directory, mkdir /data/db'); process.exit(1)",
  ],
  port: { fixed: 40_000 + (process.pid % 200) * 100 + 50 },
  open: "/",
  start: "button",
};

test("screens that do not start stop the step with the launcher's words and the start output, and the work does not run", async () => {
  let worked = false;
  await assert.rejects(
    withScreens(
      mkdtempSync(join(tmpdir(), "copy-servers-crash-")),
      [crashing],
      () => {},
      () => {
        worked = true;
        return Promise.resolve("x");
      },
    ),
    (error: unknown) =>
      error instanceof ScreensDidNotStart &&
      /\*\*Web\*\* did not answer/.test(error.message) &&
      /ENOENT: no such file or directory, mkdir \/data\/db/.test(error.message),
  );
  assert.equal(worked, false);
});

test("a product that makes its folder inside {data} starts: the data folder is there", async () => {
  const copy = mkdtempSync(join(tmpdir(), "copy-data-"));
  const first = 40_000 + (process.pid % 200) * 100 + 10;
  // Like an api's database: makes its own folder in "{data}", not "{data}".
  const api: Part = {
    ...web(first),
    id: "api",
    dependsOn: [],
    run: [
      process.execPath,
      "-e",
      `require('node:fs').mkdirSync(process.env.DB_FOLDER); ${SERVE}`,
      String(first),
    ],
    port: { fixed: first },
  };
  const [part] = withCopyEnv(
    [api],
    [{ id: "api", copyEnv: { DB_FOLDER: "{data}/db" } }],
    copy,
  ) as [Part];
  mkdirSync(join(copy, "factory"));
  const answer = await withScreens(
    join(copy, "factory"),
    [part],
    () => {},
    (started) => Promise.resolve(started),
  );
  assert.equal(answer.length, 1);
});

test("what a part wrote keeps its first lines, where a crash says what went wrong", () => {
  const lines = [
    "Error: Cannot find module 'x'",
    ...Array.from({ length: 40 }, () => "    at y"),
  ];
  const kept = shortened(lines);
  assert.equal(kept[0], "Error: Cannot find module 'x'");
  assert.ok(kept.includes("…"));
  assert.equal(kept.at(-1), "    at y");
  assert.ok(kept.length <= 16);
  assert.deepEqual(shortened(["a", "b"]), ["a", "b"]);
});
