import assert from "node:assert/strict";
import { test } from "node:test";

import {
  connectBrowser,
  knock,
  mayPressNow,
  onMayPress,
  PAGE_HEADER,
  pageHeader,
} from "../src/api/page-key.ts";

// A browser at an address, and a Kobble that knows one key and one ticket.
function browser(address: string, phone = false) {
  const kept = new Map<string, string>();
  const shown: string[] = [];
  const url = new URL(address);
  const answer = (path: string, key: string, body: { ticket?: string }) => {
    if (path === "/api/page/pressing") return { may: key === "the-key" };
    if (path === "/api/page/open") return { opened: true };
    return phone || body.ticket === "good" ? { key: "the-key" } : null;
  };
  return {
    kept,
    shown,
    storage: {
      getItem: (name: string) => kept.get(name) ?? null,
      setItem: (name: string, value: string) => {
        kept.set(name, value);
      },
    },
    location: url,
    replace: (to: string) => {
      shown.push(to);
    },
    fetch: ((path: string, init: RequestInit) => {
      const headers = init.headers as Record<string, string>;
      const body = JSON.parse((init.body as string | undefined) ?? "{}") as {
        ticket?: string;
      };
      const said = answer(path, headers[PAGE_HEADER] ?? "", body);
      return Promise.resolve(
        new Response(JSON.stringify(said ?? {}), { status: said ? 200 : 403 }),
      );
    }) as typeof fetch,
  };
}

test("a browser nobody let in may only look, and can ask to be connected", async () => {
  const one = browser("http://localhost:4300/factory");
  await knock(one);
  assert.equal(mayPressNow(), false);
  assert.deepEqual(pageHeader(one.storage), { [PAGE_HEADER]: "1" });
  assert.equal(await connectBrowser(one), true);
});

test("opened with a ticket it keeps the key, and the ticket leaves the address", async () => {
  const one = browser("http://localhost:4300/factory?project=shop#let-in=good");
  let told = 0;
  const stop = onMayPress(() => (told += 1));
  await knock(one);
  stop();
  assert.equal(mayPressNow(), true);
  assert.equal(told, 1);
  assert.deepEqual(one.shown, ["/factory?project=shop"]);
  assert.deepEqual(pageHeader(one.storage), { [PAGE_HEADER]: "the-key" });
});

test("a used ticket does not let it in", async () => {
  await knock(browser("http://localhost:4300/#let-in=used"));
  assert.equal(mayPressNow(), false);
});

test("the owner's phone, let in by the network's key, gets the key by itself", async () => {
  await knock(browser("https://192.0.2.10:4300/", true));
  assert.equal(mayPressNow(), true);
});
