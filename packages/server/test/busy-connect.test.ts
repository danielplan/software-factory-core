import assert from "node:assert/strict";
import { subscribe, unsubscribe } from "node:diagnostics_channel";
import { createServer } from "node:http";
import type { Socket } from "node:net";
import { test } from "node:test";

// The tests' setup (scripts/test-setup.mjs): a test process that stalls while
// it connects, as one does on a busy computer, still reaches its server.

// Longer than the 250 ms Node gives one of `localhost`'s addresses by itself.
const STALL_MS = 600;

test("a server is reached although the process stalls while it connects", async (t) => {
  const server = createServer((_request, response) => response.end("ok"));
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  let stalled = 0;
  const stall = (message: unknown) => {
    const { socket } = message as { socket: Socket };
    socket.once("connectionAttempt", () => {
      // Once the attempt's own time limit runs.
      process.nextTick(() => {
        stalled += 1;
        const end = Date.now() + STALL_MS;
        while (Date.now() < end);
      });
    });
  };
  subscribe("net.client.socket", stall);
  t.after(() => {
    unsubscribe("net.client.socket", stall);
    server.close();
  });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const reply = await fetch(`http://localhost:${String(address.port)}`, {
    headers: { connection: "close" },
  });
  assert.equal(await reply.text(), "ok");
  assert.ok(stalled > 0, "it never stalled");
});
