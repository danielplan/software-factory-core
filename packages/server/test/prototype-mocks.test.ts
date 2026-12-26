import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type TestContext, test } from "node:test";

import { listMocks } from "../src/prototypes/mocks/files.ts";
import { mockServer } from "../src/prototypes/mocks/serve.ts";

// The mocks of a prototype sit between the app and its real backend: what the
// backend does not know is answered by a mock, everything else passes on.

const SAVE = `export default {
  name: "Saving a pick-up time",
  request: "PUT /api/orders/:id/pick-up",
  takes: "{ time }",
  gives: "the time",
  notYet: "The daily report doesn't know it yet.",
  answer: ({ params, body, memory }) => {
    memory[params.id] = body.time;
    return { body: { time: body.time } };
  },
};`;

// Adds the pick-up time to the real orders.
const ADD = `export default {
  name: "The pick-up time on an order",
  request: "GET /api/orders",
  answer: async ({ memory, real }) => {
    const { status, body } = await real();
    return {
      status,
      body: body.map((order) => ({ ...order, pickUp: memory[order.id] ?? "" })),
    };
  },
};`;

async function listening(server: Server): Promise<string> {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  return `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
}

async function setup(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "mocks-"));
  const folder = join(root, "prototype-mocks");
  mkdirSync(folder, { recursive: true });
  const calls: string[] = [];
  const backend = createServer((request, response) => {
    calls.push(`${request.method ?? ""} ${request.url ?? ""}`);
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify([{ id: "1", name: "Lea" }]));
  });
  const real = await listening(backend);
  let at: string | null = real;
  const mocks = mockServer({
    folder,
    memory: join(root, "memory.json"),
    backend: () => at,
  });
  const url = await listening(mocks);
  t.after(() => {
    mocks.close();
    backend.close();
    rmSync(root, { recursive: true, force: true });
  });
  return {
    root,
    folder,
    url,
    calls,
    memory: join(root, "memory.json"),
    stop: () => {
      at = null;
    },
    mock: (name: string, text: string) => {
      writeFileSync(join(folder, `${name}.mjs`), text);
    },
  };
}

const save = (url: string, time: string) =>
  fetch(`${url}/api/orders/1/pick-up`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ time }),
  });

test("a new request is mocked, a known one reaches the real backend", async (t) => {
  const on = await setup(t);
  on.mock("save", SAVE);
  const saved = await save(on.url, "10:00");
  assert.deepEqual(await saved.json(), { time: "10:00" });
  assert.deepEqual(on.calls, []);
  const orders = await fetch(`${on.url}/api/orders`);
  assert.deepEqual(await orders.json(), [{ id: "1", name: "Lea" }]);
  assert.deepEqual(on.calls, ["GET /api/orders"]);
});

test("a mock adds a field to a real answer, and remembers what was saved", async (t) => {
  const on = await setup(t);
  on.mock("save", SAVE);
  on.mock("add", ADD);
  await save(on.url, "10:00");
  // A request made on a server (no browser, no service worker) sees it too.
  const orders = await fetch(`${on.url}/api/orders`);
  assert.deepEqual(await orders.json(), [
    { id: "1", name: "Lea", pickUp: "10:00" },
  ]);
  // Doodle's next change: the mock file is read again, what it kept stays.
  on.mock("add", ADD.replaceAll("pickUp", "collect"));
  const after = await fetch(`${on.url}/api/orders`);
  assert.deepEqual(await after.json(), [
    { id: "1", name: "Lea", collect: "10:00" },
  ]);
  // Start over takes the memory away.
  rmSync(on.memory);
  const fresh = await fetch(`${on.url}/api/orders`);
  assert.deepEqual(await fresh.json(), [{ id: "1", name: "Lea", collect: "" }]);
});

test("a backend that is not running says so and is never quietly mocked", async (t) => {
  const on = await setup(t);
  on.stop();
  const orders = await fetch(`${on.url}/api/orders`);
  assert.equal(orders.status, 502);
  assert.equal(
    ((await orders.json()) as { error: string }).error,
    "backend_not_running",
  );
});

test("a mock that fails says which one", async (t) => {
  const on = await setup(t);
  on.mock(
    "bad",
    `export default { name: "Bad", request: "GET /api/bad", answer: () => { throw new Error("oops"); } };`,
  );
  const bad = await fetch(`${on.url}/api/bad`);
  assert.equal(bad.status, 500);
  assert.match(
    ((await bad.json()) as { message: string }).message,
    /Bad.*oops/,
  );
});

test("a page of another origin on this computer may call it", async (t) => {
  const on = await setup(t);
  on.mock("save", SAVE);
  const asked = await fetch(`${on.url}/api/orders/1/pick-up`, {
    method: "OPTIONS",
    headers: {
      origin: "http://localhost:8081",
      "access-control-request-method": "PUT",
    },
  });
  assert.equal(asked.status, 204);
  assert.equal(
    asked.headers.get("access-control-allow-origin"),
    "http://localhost:8081",
  );
});

test("the list comes from the mocks themselves, none missing", async (t) => {
  const on = await setup(t);
  on.mock("save", SAVE);
  on.mock("add", ADD);
  // Marked only: an app that answers it itself, or what stays made up.
  on.mock(
    "message",
    `export default { name: "The message to the customer", notYet: "Nothing is sent." };`,
  );
  const listed = await listMocks(on.folder);
  assert.deepEqual(
    listed.map(({ name, kind, notYet }) => ({ name, kind, notYet })),
    [
      { name: "The pick-up time on an order", kind: "read", notYet: undefined },
      {
        name: "The message to the customer",
        kind: "outside",
        notYet: "Nothing is sent.",
      },
      {
        name: "Saving a pick-up time",
        kind: "write",
        notYet: "The daily report doesn't know it yet.",
      },
    ],
  );
  // A file that cannot be read is listed by its name, never left out.
  on.mock("broken", "export default {");
  const all = await listMocks(on.folder);
  assert.equal(all.length, 4);
  assert.ok(all.some((one) => one.name === "broken.mjs"));
});
