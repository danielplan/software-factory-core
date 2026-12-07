import assert from "node:assert/strict";
import { createServer, type OutgoingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";

import { inTheWay } from "../src/prototypes/in-the-way.ts";

// The board opens a prototype on the page the change is on, signed out and
// in a frame of another address: what keeps it from showing there is said.

async function page(
  status: number,
  headers: OutgoingHttpHeaders,
): Promise<{ url: string; close: () => void }> {
  const server = createServer((_, reply) => {
    reply.writeHead(status, headers).end("ok");
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${String(port)}/data/quotes`,
    close: () => server.close(),
  };
}

test("a page that sends the board to sign in is in the way", async () => {
  const app = await page(303, { location: "/login?next=%2Fdata%2Fquotes" });
  try {
    assert.match((await inTheWay(app.url)) ?? "", /sign-in page/);
  } finally {
    app.close();
  }
});

test("a page that may not be shown in a frame is in the way", async () => {
  for (const headers of [
    { "x-frame-options": "SAMEORIGIN" },
    { "content-security-policy": "default-src 'self', frame-ancestors 'self'" },
    { "content-security-policy": "frame-ancestors 'none'" },
  ]) {
    const app = await page(200, headers);
    try {
      assert.match((await inTheWay(app.url)) ?? "", /inside the board/);
    } finally {
      app.close();
    }
  }
});

test("a signed-in page that may be framed, or one that cannot be asked, is not", async () => {
  for (const headers of [
    {},
    {
      "content-security-policy":
        "default-src 'self'; frame-ancestors 'self' http://localhost:4300",
    },
  ]) {
    const app = await page(200, headers);
    try {
      assert.equal(await inTheWay(app.url), null);
    } finally {
      app.close();
    }
  }
  const redirect = await page(302, { location: "/today" });
  try {
    assert.equal(await inTheWay(redirect.url), null);
  } finally {
    redirect.close();
  }
  assert.equal(await inTheWay("http://127.0.0.1:1/"), null);
});
