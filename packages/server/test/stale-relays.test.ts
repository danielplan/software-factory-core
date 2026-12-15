import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { test } from "node:test";

import { stopStaleRelays, staleRelays } from "../src/relay-leftovers.ts";
import { type Program, programsOf } from "../src/processes.ts";

// A relay an earlier Kobble left is stopped when nobody listens at its
// address any more, or nothing started it any more; one that is alive, or
// another repository's, or this process's own, stays.

const scope = { repository: "acme/shop", organisation: false };

const relay = (
  pid: number,
  parent: number,
  url: string,
  target = "--repo=acme/shop",
): Program => ({
  pid,
  parent,
  command: `/usr/local/bin/gh webhook forward ${target} --events=issues --url=${url} --secret=x`,
});

test("a relay whose port nobody listens on is stale, one whose port answers is not", async () => {
  const programs: Program[] = [
    relay(10, 500, "http://127.0.0.1:1/hooks"),
    relay(11, 500, "http://127.0.0.1:2/hooks"),
    // Its helper, the extension gh runs, with the same address.
    {
      pid: 12,
      parent: 10,
      command:
        "/home/a/.local/share/gh/extensions/gh-webhook/gh-webhook forward --repo=Acme/Shop --url=http://127.0.0.1:1/hooks",
    },
  ];
  const stale = await staleRelays(programs, scope, new Set(), async (url) =>
    url.includes(":2/"),
  );
  assert.deepEqual(stale, [10, 12]);
});

test("a relay nobody started any more is stale though its port answers", async () => {
  const stale = await staleRelays(
    [relay(10, 1, "http://127.0.0.1:2/hooks")],
    scope,
    new Set(),
    async () => true,
  );
  assert.deepEqual(stale, [10]);
});

test("another repository's relay, and this process's own, are left alone", async () => {
  const programs = [
    relay(10, 500, "http://127.0.0.1:1/hooks", "--repo=acme/other"),
    relay(11, 1, "http://127.0.0.1:1/hooks"),
    relay(12, 500, "http://127.0.0.1:1/hooks", "--org=acme"),
  ];
  const stale = await staleRelays(
    programs,
    scope,
    new Set([11]),
    async () => false,
  );
  assert.deepEqual(stale, []);
});

test("programs are read from ps output", () => {
  assert.deepEqual(programsOf("  12   1 /bin/gh webhook forward\nnoise\n"), [
    { pid: 12, parent: 1, command: "/bin/gh webhook forward" },
  ]);
});

// A real program that looks like gh's relay (it is started under that
// name), on a port nobody listens on, and one on a port that is listened on.
async function startRelay(port: number, repository: string) {
  const child = spawn(
    process.execPath,
    [
      "-e",
      "setInterval(() => {}, 1000)",
      "webhook",
      "forward",
      `--repo=${repository}`,
      `--url=http://127.0.0.1:${String(port)}/hooks`,
    ],
    { argv0: "gh", stdio: "ignore", detached: true },
  );
  const ended = new Promise<void>((resolve) =>
    child.on("exit", () => {
      resolve();
    }),
  );
  // Wait for the program to be listed under its name.
  await new Promise((resolve) => setTimeout(resolve, 300));
  return { child, ended };
}

test(
  "a stale relay is stopped, a live one keeps running",
  { skip: process.platform === "win32" },
  async () => {
    const listening = createServer();
    await new Promise<void>((resolve) =>
      listening.listen(0, "127.0.0.1", resolve),
    );
    const alivePort = (listening.address() as { port: number }).port;
    const closed = createServer();
    await new Promise<void>((resolve) =>
      closed.listen(0, "127.0.0.1", resolve),
    );
    const deadPort = (closed.address() as { port: number }).port;
    await new Promise((resolve) => closed.close(resolve));
    const repository = `acme/relay-${String(process.pid)}`;
    const dead = await startRelay(deadPort, repository);
    const live = await startRelay(alivePort, repository);
    try {
      // They are this test's own children: not stopped, however stale.
      assert.equal(
        await stopStaleRelays({ repository, organisation: false }),
        0,
      );
      // Seen from another process, they are the leftovers of an earlier Kobble.
      assert.equal(
        await stopStaleRelays({ repository, organisation: false }, 2 ** 22),
        1,
      );
      await dead.ended;
      assert.equal(live.child.exitCode, null);
    } finally {
      live.child.kill();
      listening.close();
    }
  },
);
