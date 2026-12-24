import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";

import { partSchema, type Part } from "@software-factory/core";

import { Launcher } from "../src/index.ts";

// Restarting, for a check, a part this launcher started: also after it has
// stopped or failed, and never one that runs without having been started here.

// Answers with its process id; while the folder holds "broken", it fails.
const SERVER = `
if (require("node:fs").existsSync("broken")) {
  console.error("cannot read its data");
  process.exit(1);
}
require("node:http")
  .createServer((q, s) => s.end(String(process.pid)))
  .listen(Number(process.argv[1]), "127.0.0.1");
`;

async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  await new Promise((done) => server.close(done));
  return port;
}

const part = (port: number, folder?: string): Part =>
  partSchema.parse({
    folder,
    id: "api",
    name: "The server",
    area: "products",
    does: "Something.",
    start: "button",
    port: { fixed: port },
    health: "/",
    run: ["node", "-e", SERVER, String(port)],
  });

async function until(check: () => boolean): Promise<void> {
  const end = Date.now() + 5000;
  while (!check()) {
    assert.ok(Date.now() < end, "waited too long");
    await sleep(50);
  }
}

async function started(folder?: string) {
  const port = await freePort();
  const root = mkdtempSync(join(tmpdir(), "restart-owned-"));
  const launcher = new Launcher({
    root,
    parts: [part(port, folder)],
    everyMs: 100,
  });
  const view = () => launcher.state()[0];
  const pid = async () =>
    Number(await (await fetch(`http://127.0.0.1:${String(port)}/`)).text());
  const close = async () => {
    await launcher.stopAll();
    launcher.close();
    rmSync(root, { recursive: true, force: true });
  };
  return { port, root, launcher, view, pid, close };
}

test("a part that stopped unexpectedly comes back", async () => {
  const { launcher, view, pid, close } = await started();
  try {
    await launcher.start("api");
    const before = await pid();
    process.kill(before);
    await until(() => view()?.light === "problem");
    await launcher.restartOwnedPart("api");
    assert.equal(view()?.light, "running");
    assert.notEqual(await pid(), before);
  } finally {
    await close();
  }
});

test("a failed restart says why, and can be tried again", async () => {
  const { root, launcher, view, pid, close } = await started();
  try {
    await launcher.start("api");
    writeFileSync(join(root, "broken"), "");
    await assert.rejects(launcher.restartOwnedPart("api"), {
      message: /The server did not come back.*cannot read its data/s,
    });
    rmSync(join(root, "broken"));
    await launcher.restartOwnedPart("api");
    assert.equal(view()?.light, "running");
    assert.ok(await pid());
  } finally {
    await close();
  }
});

test("a part that was running already is refused and left alone", async () => {
  // This test's own server counts as the part's: it runs in the same folder.
  const { port, launcher, view, close } = await started(process.cwd());
  const outside = createServer((_request, response) => response.end("theirs"));
  await new Promise<void>((done) => outside.listen(port, "127.0.0.1", done));
  try {
    await launcher.start("api");
    assert.equal(view()?.outside, true);
    await assert.rejects(launcher.restartOwnedPart("api"), {
      message: /The server was not started by this check/,
    });
    assert.ok(outside.listening);
  } finally {
    await close();
    await new Promise((done) => outside.close(done));
  }
});

test("another program at a stopped part's address is not touched", async () => {
  const { port, launcher, view, pid, close } = await started();
  const outside = createServer((_request, response) => response.end("theirs"));
  try {
    await launcher.start("api");
    process.kill(await pid());
    await until(() => view()?.light === "problem");
    await new Promise<void>((done) => outside.listen(port, "127.0.0.1", done));
    await assert.rejects(launcher.restartOwnedPart("api"), {
      message: /did not come back.*program from another folder/s,
    });
    assert.ok(outside.listening);
  } finally {
    await close();
    outside.close();
  }
});
